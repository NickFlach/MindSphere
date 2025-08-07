import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  apiKey: text("api_key").notNull().unique(),
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  subscriptionStatus: text("subscription_status").default("free"),
  subscriptionPlan: text("subscription_plan").default("free"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const apiRequests = pgTable("api_requests", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  problem: text("problem").notNull(),
  context: jsonb("context"),
  solution: jsonb("solution"),
  confidence: integer("confidence"), // 0-100
  processingTime: integer("processing_time"), // milliseconds
  model: text("model").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const rateLimits = pgTable("rate_limits", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  requestCount: integer("request_count").default(0).notNull(),
  windowStart: timestamp("window_start").defaultNow().notNull(),
});

// Zod schemas
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const solveRequestSchema = z.object({
  problem: z.string().min(1, "Problem description is required"),
  context: z.object({
    language: z.string().optional(),
    framework: z.string().optional(),
    codebase: z.string().optional(),
    files: z.array(z.string()).optional(),
  }).optional(),
  requirements: z.array(z.string()).optional(),
  model: z.enum(["openai", "anthropic"]).optional(),
  modelId: z.string().optional(), // Specific model ID like "claude-sonnet-4"
  temperature: z.number().min(0).max(2).optional(),
  maxTokens: z.number().min(1).max(8192).optional(),
});

export const apiKeyRequestSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(6),
});

export const passwordResetRequestSchema = z.object({
  email: z.string().email("Invalid email format"),
});

export const passwordResetSchema = z.object({
  token: z.string().min(1, "Reset token is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type ApiRequest = typeof apiRequests.$inferSelect;
export type InsertApiRequest = typeof apiRequests.$inferInsert;
export type SolveRequest = z.infer<typeof solveRequestSchema>;
export type ApiKeyRequest = z.infer<typeof apiKeyRequestSchema>;
export type PasswordResetRequest = z.infer<typeof passwordResetRequestSchema>;
export type PasswordReset = z.infer<typeof passwordResetSchema>;
