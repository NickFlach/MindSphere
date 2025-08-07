import swaggerJSDoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import type { Express } from 'express';

const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'NEXUS AI Superintelligence API',
    version: '1.0.0',
    description: `
      NEXUS provides superintelligence as a service, enabling developers to integrate 
      advanced AI capabilities into their applications. The API supports multiple 
      AI models including OpenAI GPT-4o and Anthropic Claude Sonnet 4.
      
      ## Authentication
      All API endpoints (except /health and /auth/generate-key) require Bearer token authentication.
      Include your API key in the Authorization header: \`Bearer nx_sk_live_...\`
      
      ## Rate Limiting
      - Default: 1000 requests per hour per API key
      - Rate limit information is returned in response headers
      - X-RateLimit-Remaining: Number of requests remaining
      - X-RateLimit-Limit: Total requests allowed per window
      
      ## Response Format
      All responses are in JSON format with appropriate HTTP status codes.
    `,
    contact: {
      name: 'NEXUS Support',
      email: 'support@nexus-ai.dev',
    },
    license: {
      name: 'MIT',
      url: 'https://opensource.org/licenses/MIT',
    },
  },
  servers: [
    {
      url: process.env.NODE_ENV === 'production' 
        ? 'https://nexus-ai.dev' 
        : 'http://localhost:5000',
      description: process.env.NODE_ENV === 'production' 
        ? 'Production server' 
        : 'Development server',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'API Key',
        description: 'Enter your API key in the format: Bearer nx_sk_live_...',
      },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          error: {
            type: 'string',
            description: 'Error message',
          },
          retryAfter: {
            type: 'number',
            description: 'Seconds to wait before retrying (for rate limit errors)',
          },
        },
      },
      ApiKeyResponse: {
        type: 'object',
        properties: {
          apiKey: {
            type: 'string',
            example: 'nx_sk_live_abc123...',
            description: 'Your unique API key for authentication',
          },
          message: {
            type: 'string',
            example: 'User created successfully',
          },
        },
      },
      SolveRequest: {
        type: 'object',
        required: ['problem'],
        properties: {
          problem: {
            type: 'string',
            description: 'The problem or task description for the AI to solve',
            example: 'How can I optimize my React app for better performance?',
          },
          context: {
            type: 'object',
            description: 'Optional context to improve AI response quality',
            properties: {
              language: {
                type: 'string',
                example: 'TypeScript',
                description: 'Programming language being used',
              },
              framework: {
                type: 'string',
                example: 'React',
                description: 'Framework or library being used',
              },
              codebase: {
                type: 'string',
                example: 'E-commerce platform',
                description: 'Description of the codebase or project',
              },
              files: {
                type: 'array',
                items: {
                  type: 'string',
                },
                example: ['App.tsx', 'components/ProductList.tsx'],
                description: 'Relevant file names',
              },
            },
          },
          requirements: {
            type: 'array',
            items: {
              type: 'string',
            },
            example: ['Must be TypeScript compatible', 'Should not break existing tests'],
            description: 'Specific requirements or constraints',
          },
          model: {
            type: 'string',
            enum: ['openai', 'anthropic'],
            description: 'AI provider to use (deprecated, use modelId instead)',
          },
          modelId: {
            type: 'string',
            enum: ['claude-sonnet-4', 'claude-opus-4', 'claude-3-haiku', 'gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo'],
            description: 'Specific model ID to use',
            example: 'claude-sonnet-4',
          },
          temperature: {
            type: 'number',
            minimum: 0,
            maximum: 2,
            description: 'Sampling temperature (0 = deterministic, 2 = creative)',
            example: 0.7,
          },
          maxTokens: {
            type: 'number',
            minimum: 1,
            maximum: 8192,
            description: 'Maximum tokens in response',
            example: 4096,
          },
        },
      },
      SolveResponse: {
        type: 'object',
        properties: {
          solution: {
            type: 'object',
            properties: {
              approach: {
                type: 'string',
                description: 'Brief description of the solution approach',
              },
              recommendations: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    type: {
                      type: 'string',
                      description: 'Category of recommendation',
                    },
                    description: {
                      type: 'string',
                      description: 'Detailed description',
                    },
                    code: {
                      type: 'string',
                      description: 'Code example if applicable',
                    },
                    priority: {
                      type: 'string',
                      enum: ['high', 'medium', 'low'],
                      description: 'Priority level',
                    },
                  },
                },
              },
              impact: {
                type: 'object',
                properties: {
                  performance_gain: {
                    type: 'string',
                    description: 'Estimated performance improvement',
                  },
                  complexity: {
                    type: 'string',
                    enum: ['low', 'medium', 'high'],
                    description: 'Implementation complexity',
                  },
                  estimated_time: {
                    type: 'string',
                    description: 'Estimated implementation time',
                  },
                },
              },
            },
          },
          confidence: {
            type: 'number',
            minimum: 0,
            maximum: 1,
            description: 'Model confidence score (0-1)',
          },
          processing_time: {
            type: 'number',
            description: 'Processing time in milliseconds',
          },
          model_used: {
            type: 'string',
            description: 'The AI model that generated the response',
          },
          model_version: {
            type: 'string',
            description: 'Specific model version used',
          },
          fallback_used: {
            type: 'boolean',
            description: 'Whether a fallback model was used',
          },
        },
      },
      StatsResponse: {
        type: 'object',
        properties: {
          totalRequests: {
            type: 'number',
            description: 'Total API requests made',
          },
          todayRequests: {
            type: 'number',
            description: 'Requests made today',
          },
          rateLimitRemaining: {
            type: 'number',
            description: 'Remaining requests in current window',
          },
          rateLimitMax: {
            type: 'number',
            description: 'Maximum requests per window',
          },
          uptime: {
            type: 'string',
            description: 'System uptime percentage',
          },
          averageConfidence: {
            type: 'number',
            description: 'Average confidence score across all requests',
          },
          averageProcessingTime: {
            type: 'number',
            description: 'Average processing time in milliseconds',
          },
          modelUsage: {
            type: 'object',
            additionalProperties: {
              type: 'number',
            },
            description: 'Usage count by model',
          },
          weeklyTrend: {
            type: 'array',
            items: {
              type: 'number',
            },
            description: 'Request count for last 7 days',
          },
        },
      },
    },
  },
  tags: [
    {
      name: 'Health',
      description: 'Health check endpoints',
    },
    {
      name: 'Authentication',
      description: 'API key generation and management',
    },
    {
      name: 'AI',
      description: 'AI problem-solving endpoints',
    },
    {
      name: 'Analytics',
      description: 'Usage statistics and history',
    },
  ],
};

const options = {
  definition: swaggerDefinition,
  apis: ['./server/routes.ts'], // Path to the API routes
};

const swaggerSpec = swaggerJSDoc(options);

export function setupSwagger(app: Express) {
  // Serve swagger UI at /api-docs
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customCss: `
      .swagger-ui .topbar { display: none }
      .swagger-ui { font-family: system-ui, -apple-system, sans-serif; }
      .swagger-ui .info .title { color: #4f46e5; }
      .swagger-ui .btn.authorize { background-color: #4f46e5; border-color: #4f46e5; }
      .swagger-ui .btn.authorize:hover { background-color: #4338ca; border-color: #4338ca; }
    `,
    customSiteTitle: 'NEXUS API Documentation',
  }));

  // Serve OpenAPI spec as JSON
  app.get('/api-docs.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });
}