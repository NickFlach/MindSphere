// AI Model Configuration
// This file centralizes all AI model configurations and parameters

export interface ModelConfig {
  id: string;
  name: string;
  provider: "openai" | "anthropic";
  modelString: string;
  maxTokens: number;
  temperature: number;
  description: string;
  capabilities: string[];
  costPer1kTokens: number;
  contextWindow: number;
  supportsTools?: boolean;
  supportsVision?: boolean;
  supportsExtendedThinking?: boolean;
}

export const AI_MODELS: Record<string, ModelConfig> = {
  // Anthropic Models
  "claude-sonnet-4": {
    id: "claude-sonnet-4",
    name: "Claude Sonnet 4",
    provider: "anthropic",
    modelString: "claude-sonnet-4-20250514",
    maxTokens: 4096,
    temperature: 0.7,
    description: "Latest Claude model with extended thinking and tool use capabilities",
    capabilities: ["coding", "reasoning", "analysis", "tool-use", "extended-thinking"],
    costPer1kTokens: 0.003,
    contextWindow: 200000,
    supportsTools: true,
    supportsVision: true,
    supportsExtendedThinking: true,
  },
  "claude-opus-4": {
    id: "claude-opus-4",
    name: "Claude Opus 4",
    provider: "anthropic",
    modelString: "claude-3-opus-20240229", // Placeholder - update when Opus 4 is released
    maxTokens: 4096,
    temperature: 0.7,
    description: "Most capable Claude model for complex reasoning tasks",
    capabilities: ["coding", "reasoning", "analysis", "research", "tool-use"],
    costPer1kTokens: 0.015,
    contextWindow: 200000,
    supportsTools: true,
    supportsVision: true,
    supportsExtendedThinking: true,
  },
  "claude-3-haiku": {
    id: "claude-3-haiku",
    name: "Claude 3 Haiku",
    provider: "anthropic",
    modelString: "claude-3-haiku-20240307",
    maxTokens: 4096,
    temperature: 0.7,
    description: "Fast and efficient model for simple tasks",
    capabilities: ["coding", "analysis", "quick-responses"],
    costPer1kTokens: 0.00025,
    contextWindow: 200000,
    supportsTools: false,
    supportsVision: true,
    supportsExtendedThinking: false,
  },

  // OpenAI Models
  "gpt-4o": {
    id: "gpt-4o",
    name: "GPT-4o",
    provider: "openai",
    modelString: "gpt-4o",
    maxTokens: 4096,
    temperature: 0.7,
    description: "OpenAI's latest multimodal model with vision capabilities",
    capabilities: ["coding", "reasoning", "analysis", "vision", "function-calling"],
    costPer1kTokens: 0.005,
    contextWindow: 128000,
    supportsTools: true,
    supportsVision: true,
    supportsExtendedThinking: false,
  },
  "gpt-4o-mini": {
    id: "gpt-4o-mini",
    name: "GPT-4o Mini",
    provider: "openai",
    modelString: "gpt-4o-mini",
    maxTokens: 4096,
    temperature: 0.7,
    description: "Smaller, faster version of GPT-4o for efficient processing",
    capabilities: ["coding", "analysis", "quick-responses"],
    costPer1kTokens: 0.00015,
    contextWindow: 128000,
    supportsTools: true,
    supportsVision: true,
    supportsExtendedThinking: false,
  },
  "gpt-4-turbo": {
    id: "gpt-4-turbo",
    name: "GPT-4 Turbo",
    provider: "openai",
    modelString: "gpt-4-turbo-preview",
    maxTokens: 4096,
    temperature: 0.7,
    description: "Previous generation GPT-4 with 128k context",
    capabilities: ["coding", "reasoning", "analysis"],
    costPer1kTokens: 0.01,
    contextWindow: 128000,
    supportsTools: true,
    supportsVision: false,
    supportsExtendedThinking: false,
  },
};

// Model selection strategies
export const MODEL_STRATEGIES = {
  PERFORMANCE: ["claude-opus-4", "claude-sonnet-4", "gpt-4o"],
  COST_EFFECTIVE: ["claude-3-haiku", "gpt-4o-mini"],
  BALANCED: ["claude-sonnet-4", "gpt-4o"],
  VISION_CAPABLE: ["claude-sonnet-4", "gpt-4o", "gpt-4o-mini"],
  TOOL_USE: ["claude-sonnet-4", "claude-opus-4", "gpt-4o"],
  EXTENDED_THINKING: ["claude-sonnet-4", "claude-opus-4"],
};

// Default model selection based on environment
export function getDefaultModel(): string {
  const envModel = process.env.DEFAULT_AI_MODEL;
  if (envModel && AI_MODELS[envModel]) {
    return envModel;
  }
  // Default to Claude Sonnet 4 as recommended in the analysis
  return "claude-sonnet-4";
}

// Get model configuration with fallback
export function getModelConfig(modelId: string): ModelConfig {
  const config = AI_MODELS[modelId];
  if (!config) {
    console.warn(`Model ${modelId} not found, falling back to default`);
    return AI_MODELS[getDefaultModel()];
  }
  return config;
}

// Check if a model is available based on API keys
export function isModelAvailable(modelId: string): boolean {
  const config = AI_MODELS[modelId];
  if (!config) return false;

  if (config.provider === "openai") {
    return !!process.env.OPENAI_API_KEY;
  } else if (config.provider === "anthropic") {
    return !!process.env.ANTHROPIC_API_KEY;
  }
  
  return false;
}

// Get available models based on configured API keys
export function getAvailableModels(): ModelConfig[] {
  return Object.values(AI_MODELS).filter(model => isModelAvailable(model.id));
}

// Select best available model for a task
export function selectModelForTask(
  taskType: keyof typeof MODEL_STRATEGIES = "BALANCED",
  preferredProvider?: "openai" | "anthropic"
): ModelConfig | null {
  const strategy = MODEL_STRATEGIES[taskType];
  
  for (const modelId of strategy) {
    const config = AI_MODELS[modelId];
    
    if (preferredProvider && config.provider !== preferredProvider) {
      continue;
    }
    
    if (isModelAvailable(modelId)) {
      return config;
    }
  }
  
  // Fallback to any available model
  const available = getAvailableModels();
  return available.length > 0 ? available[0] : null;
}