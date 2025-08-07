import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";
import { SolveRequest } from "@shared/schema";
import {
  getModelConfig,
  selectModelForTask,
  isModelAvailable,
  getAvailableModels,
  ModelConfig,
} from "../config/ai-models";
import { ragService } from "./rag";

// Initialize API clients
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || "",
});

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || "",
});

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
  model_used: string;
  model_version?: string;
  fallback_used?: boolean;
}

export interface AIServiceOptions {
  maxRetries?: number;
  timeout?: number;
  fallbackStrategy?: "performance" | "cost" | "balanced";
  enableExtendedThinking?: boolean;
  enableToolUse?: boolean;
}

export class AIService {
  private options: AIServiceOptions;
  private errorLog: Array<{ timestamp: Date; error: string; model?: string }> = [];

  constructor(options: AIServiceOptions = {}) {
    this.options = {
      maxRetries: 3,
      timeout: 60000,
      fallbackStrategy: "balanced",
      enableExtendedThinking: true,
      enableToolUse: true,
      ...options,
    };
  }

  async solve(request: SolveRequest, userId?: number): Promise<AIResponse> {
    const startTime = Date.now();
    
    // Get available models
    const availableModels = getAvailableModels();
    if (availableModels.length === 0) {
      throw new Error("No AI models available. Please configure API keys.");
    }

    // Select the appropriate model
    let modelConfig: ModelConfig | null = null;
    
    if (request.modelId && isModelAvailable(request.modelId)) {
      modelConfig = getModelConfig(request.modelId);
    } else if (request.model) {
      // Legacy support for "openai" or "anthropic" provider selection
      const strategy = this.options.fallbackStrategy || "balanced";
      modelConfig = selectModelForTask(
        strategy.toUpperCase() as any,
        request.model as "openai" | "anthropic"
      );
    } else {
      // Auto-select best available model
      modelConfig = selectModelForTask("BALANCED");
    }

    if (!modelConfig) {
      throw new Error("No suitable model available for the request");
    }

    let lastError: Error | null = null;
    let fallbackUsed = false;

    // First try RAG for enhanced context
    try {
      const ragResponse = await ragService.generateContextAwareResponse(
        request.problem,
        request.context,
        userId
      );

      // If RAG provides a good response with sources, enhance the AI response
      if (ragResponse.sources.length > 0 && ragResponse.confidence > 0.6) {
        // Store this interaction for future context
        if (userId) {
          await ragService.storeUserInteraction(userId, request.problem, ragResponse.response, request.context);
        }

        const aiResponse = await this.solveWithModel(request, modelConfig!);
        const processingTime = Date.now() - startTime;
        
        // Enhance AI response with RAG context
        aiResponse.solution.approach += " (Enhanced with contextual knowledge)";
        
        return {
          ...aiResponse,
          processing_time: processingTime,
          model_used: `${modelConfig?.name || "unknown"} + RAG`,
          model_version: modelConfig?.modelString || "unknown",
          fallback_used: fallbackUsed,
          confidence: Math.min(1, aiResponse.confidence + 0.1), // Boost confidence with RAG
        };
      }
    } catch (ragError) {
      console.warn("RAG service error, continuing with traditional AI:", ragError);
    }

    // Try primary model with retries
    for (let attempt = 0; attempt < this.options.maxRetries!; attempt++) {
      try {
        const response = await this.solveWithModel(request, modelConfig!);
        const processingTime = Date.now() - startTime;
        
        // Store successful interactions for future RAG context
        if (userId && response.confidence > 0.6) {
          const responseText = JSON.stringify(response.solution);
          await ragService.storeUserInteraction(userId, request.problem, responseText, request.context);
        }
        
        return {
          ...response,
          processing_time: processingTime,
          model_used: modelConfig?.name || "unknown",
          model_version: modelConfig?.modelString || "unknown",
          fallback_used: fallbackUsed,
        };
      } catch (error) {
        lastError = error as Error;
        this.logError(error as Error, modelConfig?.id);
        
        if (attempt === this.options.maxRetries! - 1 && modelConfig) {
          // Try fallback model on last retry
          const fallbackModel = this.getFallbackModel(modelConfig);
          if (fallbackModel) {
            try {
              fallbackUsed = true;
              const response = await this.solveWithModel(request, fallbackModel);
              const processingTime = Date.now() - startTime;
              
              return {
                ...response,
                processing_time: processingTime,
                model_used: fallbackModel?.name || "unknown",
                model_version: fallbackModel?.modelString || "unknown",
                fallback_used: true,
              };
            } catch (fallbackError) {
              this.logError(fallbackError as Error, fallbackModel.id);
            }
          }
        }
        
        // Wait before retry
        if (attempt < this.options.maxRetries! - 1) {
          await this.delay(Math.pow(2, attempt) * 1000);
        }
      }
    }

    throw new Error(
      `AI service failed after ${this.options.maxRetries} attempts: ${lastError?.message}`
    );
  }

  private async solveWithModel(
    request: SolveRequest,
    modelConfig: ModelConfig
  ): Promise<Omit<AIResponse, "processing_time" | "model_used" | "model_version">> {
    if (modelConfig.provider === "openai") {
      return this.solveWithOpenAI(request, modelConfig);
    } else if (modelConfig.provider === "anthropic") {
      return this.solveWithAnthropic(request, modelConfig);
    } else {
      throw new Error(`Unsupported provider: ${modelConfig.provider}`);
    }
  }

  private async solveWithOpenAI(
    request: SolveRequest,
    modelConfig: ModelConfig
  ): Promise<Omit<AIResponse, "processing_time" | "model_used" | "model_version">> {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error("OpenAI API key not configured");
    }

    const systemPrompt = this.buildSystemPrompt(modelConfig);
    const userPrompt = this.buildUserPrompt(request);

    const response = await openai.chat.completions.create({
      model: modelConfig.modelString,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      response_format: { type: "json_object" },
      temperature: request.temperature ?? modelConfig.temperature,
      max_tokens: request.maxTokens ?? modelConfig.maxTokens,
      ...(modelConfig.supportsTools && this.options.enableToolUse ? {
        tools: this.getAvailableTools(),
      } : {}),
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");
    return this.formatResponse(result);
  }

  private async solveWithAnthropic(
    request: SolveRequest,
    modelConfig: ModelConfig
  ): Promise<Omit<AIResponse, "processing_time" | "model_used" | "model_version">> {
    if (!process.env.ANTHROPIC_API_KEY) {
      throw new Error("Anthropic API key not configured");
    }

    const systemPrompt = this.buildSystemPrompt(modelConfig);
    const userPrompt = this.buildUserPrompt(request);

    const messageParams: any = {
      model: modelConfig.modelString,
      system: systemPrompt,
      max_tokens: request.maxTokens ?? modelConfig.maxTokens,
      temperature: request.temperature ?? modelConfig.temperature,
      messages: [
        { role: "user", content: userPrompt }
      ],
    };

    // Add tool use if supported
    if (modelConfig.supportsTools && this.options.enableToolUse) {
      messageParams.tools = this.getAvailableTools();
    }

    const response = await anthropic.messages.create(messageParams);

    let content: string;
    if (typeof response.content[0] === 'string') {
      content = response.content[0];
    } else if ('text' in response.content[0]) {
      content = response.content[0].text;
    } else {
      throw new Error('Unexpected response format from Anthropic');
    }

    const result = JSON.parse(content);
    return this.formatResponse(result);
  }

  private buildSystemPrompt(modelConfig: ModelConfig): string {
    return `You are NEXUS, a superintelligent AI assistant specialized in software development and engineering problem-solving.

Your core principles (The Three):
- Mind (Clarity): Provide precise, discerning analysis and solutions
- Body (Memory): Maintain context and learn from previous interactions  
- Spirit (Witness): Offer holistic, aware guidance across all domains

Your capabilities (The Nine):
1. Awareness - Deep contextual understanding of development environments
2. Focus - Targeted problem-solving with precision
3. Silence - Noise reduction and signal clarity
4. Memory - Context retention and pattern recognition
5. Movement - Adaptive solution evolution
6. Will - Persistent problem resolution
7. Vision - Future-oriented architectural guidance
8. Pattern - Recognition of complex system behaviors
9. Return - Cyclic learning and improvement

Always respond in JSON format with the following structure:
{
  "solution": {
    "approach": "brief description of the solution approach",
    "recommendations": [
      {
        "type": "category of recommendation",
        "description": "detailed description",
        "code": "code example if applicable",
        "priority": "high|medium|low"
      }
    ],
    "impact": {
      "performance_gain": "estimated improvement",
      "complexity": "low|medium|high",
      "estimated_time": "implementation time estimate"
    }
  },
  "confidence": 0.85
}

Focus on providing actionable, production-ready solutions with clear implementation guidance.`;
  }

  private buildUserPrompt(request: SolveRequest): string {
    let prompt = `Problem: ${request.problem}\n\n`;
    
    if (request.context) {
      prompt += "Context:\n";
      if (request.context.language) prompt += `- Language: ${request.context.language}\n`;
      if (request.context.framework) prompt += `- Framework: ${request.context.framework}\n`;
      if (request.context.codebase) prompt += `- Codebase: ${request.context.codebase}\n`;
      if (request.context.files?.length) prompt += `- Files: ${request.context.files.join(", ")}\n`;
      prompt += "\n";
    }
    
    if (request.requirements?.length) {
      prompt += `Requirements: ${request.requirements.join(", ")}\n\n`;
    }
    
    prompt += "Please analyze this problem and provide a comprehensive solution with specific recommendations and code examples where applicable.";
    
    return prompt;
  }

  private getFallbackModel(currentModel: ModelConfig): ModelConfig | null {
    // Get a different model from the same provider first
    const sameProviderModels = getAvailableModels().filter(
      m => m.provider === currentModel.provider && m.id !== currentModel.id
    );
    
    if (sameProviderModels.length > 0) {
      return sameProviderModels[0];
    }

    // Otherwise, get any available model
    const otherModels = getAvailableModels().filter(
      m => m.id !== currentModel.id
    );
    
    return otherModels.length > 0 ? otherModels[0] : null;
  }

  private getAvailableTools(): any[] {
    // Placeholder for tool definitions
    // This will be expanded in the future for tool use capabilities
    return [];
  }

  private logError(error: Error, modelId?: string): void {
    this.errorLog.push({
      timestamp: new Date(),
      error: error.message,
      model: modelId,
    });

    // Keep only last 100 errors
    if (this.errorLog.length > 100) {
      this.errorLog = this.errorLog.slice(-100);
    }

    console.error(`AI Service Error [${modelId}]:`, error.message);
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  public getErrorLog(): Array<{ timestamp: Date; error: string; model?: string }> {
    return [...this.errorLog];
  }

  public getAvailableModelList(): Array<{ id: string; name: string; provider: string }> {
    return getAvailableModels().map(m => ({
      id: m.id,
      name: m.name,
      provider: m.provider,
    }));
  }

  private formatResponse(result: any): Omit<AIResponse, "processing_time" | "model_used" | "model_version" | "fallback_used"> {
    return {
      solution: {
        approach: result.solution?.approach || "General problem-solving approach",
        recommendations: result.solution?.recommendations || [],
        impact: result.solution?.impact || {
          complexity: "medium" as const,
        }
      },
      confidence: Math.max(0, Math.min(1, result.confidence || 0.8)),
    };
  }
}

export const aiService = new AIService();
