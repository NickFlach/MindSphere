import { users, apiRequests, rateLimits, type User, type InsertUser, type ApiRequest, type InsertApiRequest } from "@shared/schema";
import { eq, and, gte } from "drizzle-orm";

export interface IStorage {
  // User management
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByApiKey(apiKey: string): Promise<User | undefined>;
  createUser(user: InsertUser & { apiKey: string }): Promise<User>;
  
  // API request tracking
  createApiRequest(request: InsertApiRequest): Promise<ApiRequest>;
  getUserRequests(userId: number, limit?: number): Promise<ApiRequest[]>;
  
  // Rate limiting
  checkRateLimit(userId: number, windowMinutes: number, maxRequests: number): Promise<{ allowed: boolean; remaining: number }>;
  incrementRateLimit(userId: number): Promise<void>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private apiRequests: Map<number, ApiRequest>;
  private rateLimits: Map<number, { count: number; windowStart: Date }>;
  private currentUserId: number;
  private currentRequestId: number;

  constructor() {
    this.users = new Map();
    this.apiRequests = new Map();
    this.rateLimits = new Map();
    this.currentUserId = 1;
    this.currentRequestId = 1;
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async getUserByApiKey(apiKey: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.apiKey === apiKey);
  }

  async createUser(insertUser: InsertUser & { apiKey: string }): Promise<User> {
    const id = this.currentUserId++;
    const user: User = {
      ...insertUser,
      id,
      createdAt: new Date(),
    };
    this.users.set(id, user);
    return user;
  }

  async createApiRequest(request: InsertApiRequest): Promise<ApiRequest> {
    const id = this.currentRequestId++;
    const apiRequest: ApiRequest = {
      ...request,
      id,
      createdAt: new Date(),
    };
    this.apiRequests.set(id, apiRequest);
    return apiRequest;
  }

  async getUserRequests(userId: number, limit: number = 50): Promise<ApiRequest[]> {
    return Array.from(this.apiRequests.values())
      .filter(req => req.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);
  }

  async checkRateLimit(userId: number, windowMinutes: number, maxRequests: number): Promise<{ allowed: boolean; remaining: number }> {
    const now = new Date();
    const windowStart = new Date(now.getTime() - windowMinutes * 60 * 1000);
    
    const userLimit = this.rateLimits.get(userId);
    if (!userLimit || userLimit.windowStart < windowStart) {
      // Reset window
      this.rateLimits.set(userId, { count: 0, windowStart: now });
      return { allowed: true, remaining: maxRequests - 1 };
    }

    const remaining = maxRequests - userLimit.count;
    return { allowed: remaining > 0, remaining: Math.max(0, remaining) };
  }

  async incrementRateLimit(userId: number): Promise<void> {
    const userLimit = this.rateLimits.get(userId);
    if (userLimit) {
      userLimit.count++;
    } else {
      this.rateLimits.set(userId, { count: 1, windowStart: new Date() });
    }
  }
}

export const storage = new MemStorage();
