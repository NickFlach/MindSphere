import { users, apiRequests, rateLimits, type User, type InsertUser, type ApiRequest, type InsertApiRequest } from "@shared/schema";
import { eq, and, gte, sql, desc } from "drizzle-orm";
import { db } from "./db";

export interface IStorage {
  // User management
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByApiKey(apiKey: string): Promise<User | undefined>;
  createUser(user: InsertUser & { apiKey: string }): Promise<User>;
  
  // Stripe integration
  updateUserStripeInfo(userId: number, stripeCustomerId: string, stripeSubscriptionId?: string): Promise<User>;
  updateUserSubscription(userId: number, subscriptionStatus: string, subscriptionPlan: string): Promise<User>;
  
  // API request tracking
  createApiRequest(request: InsertApiRequest): Promise<ApiRequest>;
  getUserRequests(userId: number, limit?: number): Promise<ApiRequest[]>;
  
  // Rate limiting
  checkRateLimit(userId: number, windowMinutes: number, maxRequests: number): Promise<{ allowed: boolean; remaining: number }>;
  incrementRateLimit(userId: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByApiKey(apiKey: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.apiKey, apiKey));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser & { apiKey: string }): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async createApiRequest(request: InsertApiRequest): Promise<ApiRequest> {
    const [apiRequest] = await db
      .insert(apiRequests)
      .values(request)
      .returning();
    return apiRequest;
  }

  async getUserRequests(userId: number, limit: number = 50): Promise<ApiRequest[]> {
    return await db
      .select()
      .from(apiRequests)
      .where(eq(apiRequests.userId, userId))
      .orderBy(desc(apiRequests.createdAt))
      .limit(limit);
  }

  async checkRateLimit(userId: number, windowMinutes: number, maxRequests: number): Promise<{ allowed: boolean; remaining: number }> {
    const now = new Date();
    const windowStart = new Date(now.getTime() - windowMinutes * 60 * 1000);
    
    // Get or create rate limit record
    let [rateLimit] = await db
      .select()
      .from(rateLimits)
      .where(eq(rateLimits.userId, userId));

    if (!rateLimit || rateLimit.windowStart < windowStart) {
      // Reset or create window
      if (rateLimit) {
        await db
          .update(rateLimits)
          .set({ requestCount: 0, windowStart: now })
          .where(eq(rateLimits.userId, userId));
      } else {
        await db
          .insert(rateLimits)
          .values({ userId, requestCount: 0, windowStart: now });
      }
      return { allowed: true, remaining: maxRequests - 1 };
    }

    const remaining = maxRequests - rateLimit.requestCount;
    return { allowed: remaining > 0, remaining: Math.max(0, remaining) };
  }

  async incrementRateLimit(userId: number): Promise<void> {
    // Get existing rate limit record
    const [rateLimit] = await db
      .select()
      .from(rateLimits)
      .where(eq(rateLimits.userId, userId));

    if (rateLimit) {
      // Update existing record
      await db
        .update(rateLimits)
        .set({ requestCount: rateLimit.requestCount + 1 })
        .where(eq(rateLimits.userId, userId));
    } else {
      // Create new record
      await db
        .insert(rateLimits)
        .values({ userId, requestCount: 1, windowStart: new Date() });
    }
  }

  async updateUserStripeInfo(userId: number, stripeCustomerId: string, stripeSubscriptionId?: string): Promise<User> {
    const updateData: Partial<User> = {
      stripeCustomerId,
    };
    
    if (stripeSubscriptionId) {
      updateData.stripeSubscriptionId = stripeSubscriptionId;
    }
    
    const [user] = await db
      .update(users)
      .set(updateData)
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async updateUserSubscription(userId: number, subscriptionStatus: string, subscriptionPlan: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ 
        subscriptionStatus,
        subscriptionPlan
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }
}

export const storage = new DatabaseStorage();
