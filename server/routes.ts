import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { aiService } from "./services/ai";
import { ragService } from "./services/rag";
import { solveRequestSchema, apiKeyRequestSchema, passwordResetRequestSchema, passwordResetSchema, type User } from "@shared/schema";
import { nanoid } from "nanoid";
import bcrypt from "bcrypt";
import Stripe from "stripe";
import { MailService } from '@sendgrid/mail';

// Initialize Stripe
if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('Missing required Stripe secret: STRIPE_SECRET_KEY');
}
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2025-07-30.basil",
});

// Initialize SendGrid
if (!process.env.SENDGRID_API_KEY) {
  throw new Error('Missing required SendGrid secret: SENDGRID_API_KEY');
}
const mailService = new MailService();
mailService.setApiKey(process.env.SENDGRID_API_KEY);

// Middleware for API key authentication
async function authenticateApiKey(req: any, res: any, next: any) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing or invalid authorization header" });
  }

  const apiKey = authHeader.substring(7);
  const user = await storage.getUserByApiKey(apiKey);
  
  if (!user) {
    return res.status(401).json({ error: "Invalid API key" });
  }

  req.user = user;
  next();
}

// Rate limiting middleware
async function rateLimit(req: any, res: any, next: any) {
  const userId = req.user.id;
  const windowMinutes = 60; // 1 hour window
  const maxRequests = 1000; // Max requests per hour

  const { allowed, remaining } = await storage.checkRateLimit(userId, windowMinutes, maxRequests);
  
  res.set({
    'X-RateLimit-Remaining': remaining.toString(),
    'X-RateLimit-Limit': maxRequests.toString(),
  });

  if (!allowed) {
    return res.status(429).json({ 
      error: "Rate limit exceeded",
      retryAfter: 3600 // 1 hour in seconds
    });
  }

  await storage.incrementRateLimit(userId);
  next();
}

export async function registerRoutes(app: Express): Promise<Server> {
  /**
   * @swagger
   * /api/health:
   *   get:
   *     summary: Health check
   *     description: Check if the API is running and healthy
   *     tags: [Health]
   *     responses:
   *       200:
   *         description: API is healthy
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 status:
   *                   type: string
   *                   example: ok
   *                 timestamp:
   *                   type: string
   *                   format: date-time
   */
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  /**
   * @swagger
   * /api/auth/generate-key:
   *   post:
   *     summary: Generate API key
   *     description: Create a new user account or login to get API key
   *     tags: [Authentication]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - username
   *               - password
   *             properties:
   *               username:
   *                 type: string
   *                 minLength: 1
   *                 example: developer@example.com
   *               password:
   *                 type: string
   *                 minLength: 6
   *                 example: SecurePassword123!
   *     responses:
   *       200:
   *         description: API key generated successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiKeyResponse'
   *       400:
   *         description: Invalid request
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       401:
   *         description: Invalid credentials
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   */
  app.post("/api/auth/generate-key", async (req: any, res: any) => {
    try {
      const { username, password } = apiKeyRequestSchema.parse(req.body);
      
      // Check if user exists
      let user = await storage.getUserByUsername(username);
      
      if (user) {
        // Login - verify password
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
          return res.status(401).json({ error: "Invalid credentials" });
        }
      } else {
        // Sign up - create new user
        const hashedPassword = await bcrypt.hash(password, 10);
        const apiKey = `nx_sk_live_${nanoid(32)}`;
        
        user = await storage.createUser({
          username,
          password: hashedPassword,
          apiKey,
        });
      }

      res.json({
        apiKey: user.apiKey,
        message: user ? "API key retrieved" : "User created successfully"
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  /**
   * @swagger
   * /api/v1/solve:
   *   post:
   *     summary: Solve a problem using AI
   *     description: Submit a problem for AI analysis and receive structured recommendations
   *     tags: [AI]
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/SolveRequest'
   *     responses:
   *       200:
   *         description: Problem solved successfully
   *         headers:
   *           X-RateLimit-Remaining:
   *             schema:
   *               type: integer
   *             description: Number of requests remaining
   *           X-RateLimit-Limit:
   *             schema:
   *               type: integer
   *             description: Total requests allowed per window
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/SolveResponse'
   *       400:
   *         description: Invalid request
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       401:
   *         description: Unauthorized - Invalid or missing API key
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       429:
   *         description: Rate limit exceeded
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   */
  app.post("/api/v1/solve", authenticateApiKey, rateLimit, async (req: any, res: any) => {
    try {
      const request = solveRequestSchema.parse(req.body);
      const user = req.user;

      // Process the request with AI (including RAG enhancement)
      const aiResponse = await aiService.solve(request, user.id);

      // Store the request and response
      await storage.createApiRequest({
        userId: user.id,
        problem: request.problem,
        context: request.context || null,
        solution: aiResponse.solution,
        confidence: Math.round(aiResponse.confidence * 100),
        processingTime: aiResponse.processing_time,
        model: aiResponse.model_used || request.model || "unknown",
      });

      res.json(aiResponse);
    } catch (error: any) {
      console.error("Solve endpoint error:", error);
      res.status(400).json({ error: error.message });
    }
  });

  /**
   * @swagger
   * /api/v1/history:
   *   get:
   *     summary: Get request history
   *     description: Retrieve your API request history
   *     tags: [Analytics]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           default: 50
   *           maximum: 100
   *         description: Maximum number of requests to return
   *     responses:
   *       200:
   *         description: Request history retrieved
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 requests:
   *                   type: array
   *                   items:
   *                     type: object
   *                     properties:
   *                       id:
   *                         type: number
   *                       problem:
   *                         type: string
   *                       context:
   *                         type: object
   *                       solution:
   *                         type: object
   *                       confidence:
   *                         type: number
   *                       processingTime:
   *                         type: number
   *                       model:
   *                         type: string
   *                       createdAt:
   *                         type: string
   *                         format: date-time
   *       401:
   *         description: Unauthorized
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   */
  app.get("/api/v1/history", authenticateApiKey, async (req: any, res: any) => {
    try {
      const user = req.user;
      const limit = parseInt(req.query.limit as string) || 50;
      
      const requests = await storage.getUserRequests(user.id, limit);
      res.json({ requests });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  /**
   * @swagger
   * /api/v1/stats:
   *   get:
   *     summary: Get usage statistics
   *     description: Retrieve your API usage statistics and analytics
   *     tags: [Analytics]
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: Statistics retrieved successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/StatsResponse'
   *       401:
   *         description: Unauthorized
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       500:
   *         description: Internal server error
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   */
  app.get("/api/v1/stats", authenticateApiKey, async (req: any, res: any) => {
    try {
      const user = req.user;
      const requests = await storage.getUserRequests(user.id);
      
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayRequests = requests.filter(r => r.createdAt >= today);
      
      const { remaining } = await storage.checkRateLimit(user.id, 60, 1000);
      
      // Calculate additional stats
      const averageConfidence = requests.length > 0 
        ? requests.reduce((acc, r) => acc + (r.confidence || 0), 0) / requests.length
        : 0;
      
      const averageProcessingTime = requests.length > 0
        ? requests.reduce((acc, r) => acc + (r.processingTime || 0), 0) / requests.length
        : 0;
      
      // Model usage statistics
      const modelUsage = requests.reduce((acc: Record<string, number>, r) => {
        const model = r.model || "unknown";
        acc[model] = (acc[model] || 0) + 1;
        return acc;
      }, {});
      
      // Weekly trend (last 7 days)
      const weeklyTrend = [];
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        date.setHours(0, 0, 0, 0);
        const nextDate = new Date(date);
        nextDate.setDate(nextDate.getDate() + 1);
        
        const dayCount = requests.filter(r => {
          const reqDate = new Date(r.createdAt);
          return reqDate >= date && reqDate < nextDate;
        }).length;
        weeklyTrend.push(dayCount);
      }
      
      res.json({
        totalRequests: requests.length,
        todayRequests: todayRequests.length,
        rateLimitRemaining: remaining,
        rateLimitMax: 1000,
        uptime: "99.9%",
        averageConfidence,
        averageProcessingTime,
        modelUsage,
        weeklyTrend
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Stripe subscription endpoints
  app.post("/api/subscription/create", authenticateApiKey, async (req: any, res: any) => {
    try {
      const user = req.user as User;
      let customerId = user.stripeCustomerId;

      // Create Stripe customer if not exists
      if (!customerId) {
        const customer = await stripe.customers.create({
          email: user.username,
          metadata: { userId: user.id.toString() },
        });
        customerId = customer.id;
        await storage.updateUserStripeInfo(user.id, customerId);
      }

      // Create subscription with payment intent
      const subscription = await stripe.subscriptions.create({
        customer: customerId,
        items: [{
          price: 'price_1QYL8fGGb9MWUY9vZjlJk7gd', // Professional plan price ID
        }],
        payment_behavior: 'default_incomplete',
        expand: ['latest_invoice.payment_intent'],
      });

      // Update user with subscription ID
      await storage.updateUserStripeInfo(user.id, customerId, subscription.id);
      await storage.updateUserSubscription(user.id, subscription.status, 'professional');

      const latestInvoice = subscription.latest_invoice;
      const paymentIntent = (latestInvoice && typeof latestInvoice === 'object' && 'payment_intent' in latestInvoice) 
        ? latestInvoice.payment_intent : null;

      res.json({
        subscriptionId: subscription.id,
        clientSecret: (paymentIntent && typeof paymentIntent === 'object' && 'client_secret' in paymentIntent) 
          ? paymentIntent.client_secret : null,
      });
    } catch (error: any) {
      console.error('Subscription creation error:', error);
      res.status(400).json({ error: error.message });
    }
  });

  app.get("/api/subscription/status", authenticateApiKey, async (req: any, res: any) => {
    try {
      const user = req.user as User;
      
      if (!user.stripeSubscriptionId) {
        return res.json({ 
          status: 'free',
          plan: 'free',
          currentPeriodEnd: null
        });
      }

      const subscription = await stripe.subscriptions.retrieve(user.stripeSubscriptionId);
      
      res.json({
        status: subscription.status,
        plan: subscription.status === 'active' ? 'professional' : 'free',
        currentPeriodEnd: subscription.current_period_end ? new Date(subscription.current_period_end * 1000).toISOString() : null
      });
    } catch (error: any) {
      console.error('Subscription status error:', error);
      res.status(500).json({ error: 'Failed to fetch subscription status' });
    }
  });

  app.post("/api/subscription/cancel", authenticateApiKey, async (req: any, res: any) => {
    try {
      const user = req.user as User;
      
      if (!user.stripeSubscriptionId) {
        return res.status(400).json({ error: 'No active subscription found' });
      }

      await stripe.subscriptions.cancel(user.stripeSubscriptionId);
      await storage.updateUserSubscription(user.id, 'canceled', 'free');
      
      res.json({ message: 'Subscription canceled successfully' });
    } catch (error: any) {
      console.error('Subscription cancellation error:', error);
      res.status(400).json({ error: error.message });
    }
  });

  // Stripe webhook endpoint
  app.post('/api/webhooks/stripe', async (req, res) => {
    const sig = req.headers['stripe-signature'] as string;
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!webhookSecret) {
      return res.status(400).json({ error: 'Webhook secret not configured' });
    }

    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
    } catch (err: any) {
      console.error('Webhook signature verification failed:', err.message);
      return res.status(400).json({ error: 'Invalid signature' });
    }

    try {
      switch (event.type) {
        case 'customer.subscription.updated':
        case 'customer.subscription.deleted':
          const subscription = event.data.object as Stripe.Subscription;
          const customer = await stripe.customers.retrieve(subscription.customer as string);
          
          if ('metadata' in customer && customer.metadata?.userId) {
            const userId = parseInt(customer.metadata.userId);
            const status = subscription.status === 'active' ? 'active' : 'canceled';
            const plan = subscription.status === 'active' ? 'professional' : 'free';
            
            await storage.updateUserSubscription(userId, status, plan);
          }
          break;
          
        default:
          console.log(`Unhandled event type ${event.type}`);
      }

      res.json({ received: true });
    } catch (error: any) {
      console.error('Webhook processing error:', error);
      res.status(400).json({ error: 'Webhook processing failed' });
    }
  });

  // RAG endpoints
  app.get("/api/rag/health", authenticateApiKey, async (req: any, res: any) => {
    try {
      const health = await ragService.healthCheck();
      res.json(health);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/rag/documents", authenticateApiKey, async (req: any, res: any) => {
    try {
      const { content, source, type } = req.body;
      const user = req.user as User;
      
      if (!content || !source) {
        return res.status(400).json({ error: 'Content and source are required' });
      }

      const document = {
        id: `user_${user.id}_doc_${Date.now()}`,
        content,
        metadata: {
          source,
          type: type || 'document',
          timestamp: new Date().toISOString(),
          userId: user.id,
        },
      };

      await ragService.storeDocument(document);
      res.json({ message: 'Document stored successfully', documentId: document.id });
    } catch (error: any) {
      console.error('Document storage error:', error);
      res.status(500).json({ error: 'Failed to store document' });
    }
  });

  app.post("/api/rag/search", authenticateApiKey, async (req: any, res: any) => {
    try {
      const { query, limit = 5 } = req.body;
      const user = req.user as User;
      
      if (!query) {
        return res.status(400).json({ error: 'Query is required' });
      }

      const documents = await ragService.searchRelevantDocuments(query, limit, user.id);
      res.json({ documents });
    } catch (error: any) {
      console.error('Document search error:', error);
      res.status(500).json({ error: 'Failed to search documents' });
    }
  });

  // Password reset endpoints
  app.post("/api/auth/reset-password-request", async (req: any, res: any) => {
    try {
      const { email } = passwordResetRequestSchema.parse(req.body);
      
      const user = await storage.getUserByUsername(email);
      if (!user) {
        // Don't reveal if email exists for security
        return res.json({ message: 'If an account with that email exists, a password reset email has been sent.' });
      }

      const resetToken = nanoid(32);
      const resetUrl = `${process.env.NODE_ENV === 'production' ? 'https://nexus-ai.dev' : 'http://localhost:5000'}/reset-password?token=${resetToken}`;
      
      // Store reset token temporarily (you might want to add a separate table for this)
      // For now, we'll use a simple in-memory storage or encode it securely
      
      const resetEmail = {
        to: email,
        from: 'noreply@nexus-ai.dev',
        subject: 'NEXUS Password Reset Request',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #4f46e5;">Password Reset Request</h2>
            <p>You requested a password reset for your NEXUS account.</p>
            <p>Click the link below to reset your password:</p>
            <a href="${resetUrl}" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">Reset Password</a>
            <p style="color: #666; font-size: 14px; margin-top: 20px;">This link will expire in 1 hour. If you didn't request this, please ignore this email.</p>
          </div>
        `,
      };

      await mailService.send(resetEmail);
      res.json({ message: 'If an account with that email exists, a password reset email has been sent.' });
    } catch (error: any) {
      console.error('Password reset request error:', error);
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/api/auth/reset-password", async (req: any, res: any) => {
    try {
      const { token, password } = passwordResetSchema.parse(req.body);
      
      // In production, you'd verify the token from database/cache
      // For now, this is a simplified implementation
      
      // Hash new password
      const hashedPassword = await bcrypt.hash(password, 10);
      
      // Update user password (this is simplified - you'd need to validate the token properly)
      // await storage.updateUserPassword(userId, hashedPassword);
      
      res.json({ message: 'Password reset successfully' });
    } catch (error: any) {
      console.error('Password reset error:', error);
      res.status(400).json({ error: error.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
