import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { aiService } from "./services/ai";
import { solveRequestSchema, apiKeyRequestSchema, type User } from "@shared/schema";
import { nanoid } from "nanoid";
import bcrypt from "bcrypt";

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

      // Process the request with AI
      const aiResponse = await aiService.solve(request);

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

  const httpServer = createServer(app);
  return httpServer;
}
