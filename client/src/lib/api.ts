import { apiRequest } from "./queryClient";

export interface SolveRequest {
  problem: string;
  context?: {
    language?: string;
    framework?: string;
    codebase?: string;
    files?: string[];
  };
  requirements?: string[];
  model?: "openai" | "anthropic";
}

export interface AIResponse {
  solution: {
    approach: string;
    recommendations: Array<{
      type: string;
      description: string;
      code?: string;
      priority?: "high" | "medium" | "low";
    }>;
    impact?: {
      performance_gain?: string;
      complexity?: "low" | "medium" | "high";
      estimated_time?: string;
    };
  };
  confidence: number;
  processing_time: number;
}

export interface UserStats {
  totalRequests: number;
  todayRequests: number;
  rateLimitRemaining: number;
  rateLimitMax: number;
  uptime: string;
}

export interface ApiKeyResponse {
  apiKey: string;
  message: string;
}

export const api = {
  generateApiKey: async (username: string, password: string): Promise<ApiKeyResponse> => {
    const response = await apiRequest("POST", "/api/auth/generate-key", {
      username,
      password,
    });
    return response.json();
  },

  solve: async (request: SolveRequest): Promise<AIResponse> => {
    const response = await apiRequest("POST", "/api/v1/solve", request);
    return response.json();
  },

  getStats: async (): Promise<UserStats> => {
    const response = await apiRequest("GET", "/api/v1/stats");
    return response.json();
  },

  getHistory: async (limit?: number): Promise<{ requests: any[] }> => {
    const url = limit ? `/api/v1/history?limit=${limit}` : "/api/v1/history";
    const response = await apiRequest("GET", url);
    return response.json();
  },
};
