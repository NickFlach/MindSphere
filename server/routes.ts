import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { aiService } from "./services/ai";
import { solveRequestSchema, apiKeyRequestSchema, type User } from "@shared/schema";
import { nanoid } from "nanoid";
import bcrypt from "bcrypt";

// Extend Express Request type to include user
interface AuthenticatedRequest extends Request {
  user: User;
}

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
  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // Generate API key (sign up/login)
  app.post("/api/auth/generate-key", async (req, res) => {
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
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  // Main solve endpoint
  app.post("/api/v1/solve", authenticateApiKey, rateLimit, async (req, res) => {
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
        model: request.model,
      });

      res.json(aiResponse);
    } catch (error) {
      console.error("Solve endpoint error:", error);
      res.status(400).json({ error: error.message });
    }
  });

  // Get user's request history
  app.get("/api/v1/history", authenticateApiKey, async (req, res) => {
    try {
      const user = req.user;
      const limit = parseInt(req.query.limit as string) || 50;
      
      const requests = await storage.getUserRequests(user.id, limit);
      res.json({ requests });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get user stats
  app.get("/api/v1/stats", authenticateApiKey, async (req, res) => {
    try {
      const user = req.user;
      const requests = await storage.getUserRequests(user.id);
      
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayRequests = requests.filter(r => r.createdAt >= today);
      
      const { remaining } = await storage.checkRateLimit(user.id, 60, 1000);
      
      res.json({
        totalRequests: requests.length,
        todayRequests: todayRequests.length,
        rateLimitRemaining: remaining,
        rateLimitMax: 1000,
        uptime: "99.9%"
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
