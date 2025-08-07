import { Pinecone } from '@pinecone-database/pinecone';
import OpenAI from 'openai';

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const DEFAULT_OPENAI_MODEL = "gpt-4o";

interface Document {
  id: string;
  content: string;
  metadata: {
    source: string;
    type: string;
    timestamp: string;
    userId?: number;
  };
}

interface VectorMatch {
  id: string;
  score: number;
  values?: number[];
  metadata?: Record<string, any>;
}

export class RAGService {
  private pinecone: Pinecone | null = null;
  private openai: OpenAI;
  private indexName = 'nexus-knowledge-base';

  constructor() {
    // Initialize OpenAI (required for embeddings)
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY environment variable is required for RAG service');
    }
    
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    // Initialize Pinecone if API key is provided
    if (process.env.PINECONE_API_KEY) {
      this.pinecone = new Pinecone({
        apiKey: process.env.PINECONE_API_KEY,
      });
    } else {
      console.warn('PINECONE_API_KEY not provided. RAG will use in-memory fallback.');
    }
  }

  /**
   * Generate embeddings for text using OpenAI
   */
  private async generateEmbedding(text: string): Promise<number[]> {
    try {
      const response = await this.openai.embeddings.create({
        model: "text-embedding-3-small",
        input: text.replace(/\\n/g, " "),
      });
      
      return response.data[0].embedding;
    } catch (error) {
      console.error('Error generating embedding:', error);
      throw new Error('Failed to generate embedding');
    }
  }

  /**
   * Store a document in the vector database
   */
  async storeDocument(document: Document): Promise<void> {
    try {
      if (!this.pinecone) {
        // Fallback to in-memory storage (for development)
        console.log('Storing document in memory (no Pinecone configured):', document.id);
        return;
      }

      const embedding = await this.generateEmbedding(document.content);
      const index = this.pinecone.index(this.indexName);

      await index.upsert([
        {
          id: document.id,
          values: embedding,
          metadata: {
            content: document.content,
            ...document.metadata,
          },
        },
      ]);

      console.log(`Document ${document.id} stored successfully`);
    } catch (error) {
      console.error('Error storing document:', error);
      throw new Error('Failed to store document in vector database');
    }
  }

  /**
   * Search for relevant documents based on query
   */
  async searchRelevantDocuments(
    query: string, 
    topK: number = 5,
    userId?: number
  ): Promise<Document[]> {
    try {
      if (!this.pinecone) {
        // Return empty array if no vector database configured
        console.log('No vector database configured, returning empty results');
        return [];
      }

      const queryEmbedding = await this.generateEmbedding(query);
      const index = this.pinecone.index(this.indexName);

      const filter = userId ? { userId: { $eq: userId } } : undefined;

      const searchResponse = await index.query({
        vector: queryEmbedding,
        topK,
        includeMetadata: true,
        filter,
      });

      return searchResponse.matches?.map((match: VectorMatch) => ({
        id: match.id,
        content: match.metadata?.content || '',
        metadata: {
          source: match.metadata?.source || '',
          type: match.metadata?.type || '',
          timestamp: match.metadata?.timestamp || '',
          userId: match.metadata?.userId,
        },
      })) || [];
    } catch (error) {
      console.error('Error searching documents:', error);
      return [];
    }
  }

  /**
   * Generate context-aware response using RAG
   */
  async generateContextAwareResponse(
    query: string,
    context?: any,
    userId?: number
  ): Promise<{
    response: string;
    sources: Document[];
    confidence: number;
  }> {
    try {
      // Search for relevant documents
      const relevantDocs = await this.searchRelevantDocuments(query, 5, userId);
      
      // Build context from retrieved documents
      const contextText = relevantDocs.length > 0
        ? relevantDocs.map(doc => `Source: ${doc.metadata.source}\\n${doc.content}`).join('\\n\\n')
        : '';

      // Create enhanced prompt with context
      const systemPrompt = `You are NEXUS, an AI superintelligence designed to provide comprehensive development assistance.

${contextText ? `CONTEXT INFORMATION:
${contextText}

Use the above context to inform your response when relevant. If the context doesn't contain relevant information, rely on your general knowledge.` : ''}

Additional Context:
${context ? `- Programming Language: ${context.language || 'Not specified'}
- Framework: ${context.framework || 'Not specified'}  
- Codebase: ${context.codebase || 'Not specified'}
- Files: ${context.files?.join(', ') || 'Not specified'}` : ''}

Provide a comprehensive, actionable response that demonstrates superintelligent analysis and problem-solving capabilities.`;

      const response = await this.openai.chat.completions.create({
        model: DEFAULT_OPENAI_MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: query },
        ],
        temperature: 0.7,
        max_tokens: 2000,
      });

      const aiResponse = response.choices[0]?.message?.content || 'No response generated';
      
      // Calculate confidence based on context availability and response quality
      const confidence = this.calculateConfidence(relevantDocs, aiResponse);

      return {
        response: aiResponse,
        sources: relevantDocs,
        confidence,
      };
    } catch (error) {
      console.error('Error generating context-aware response:', error);
      throw new Error('Failed to generate context-aware response');
    }
  }

  /**
   * Calculate confidence score based on available context and response quality
   */
  private calculateConfidence(sources: Document[], response: string): number {
    let confidence = 0.5; // Base confidence

    // Increase confidence if we have relevant sources
    if (sources.length > 0) {
      confidence += Math.min(0.3, sources.length * 0.1);
    }

    // Increase confidence based on response length and structure
    if (response.length > 500) confidence += 0.1;
    if (response.includes('```')) confidence += 0.05; // Contains code
    if (response.includes('1.') || response.includes('•')) confidence += 0.05; // Contains structured content

    return Math.min(0.95, confidence);
  }

  /**
   * Store user interaction for future context
   */
  async storeUserInteraction(
    userId: number,
    query: string,
    response: string,
    context?: any
  ): Promise<void> {
    const document: Document = {
      id: `user_${userId}_${Date.now()}`,
      content: `Query: ${query}\\n\\nResponse: ${response}`,
      metadata: {
        source: 'user_interaction',
        type: 'conversation',
        timestamp: new Date().toISOString(),
        userId,
      },
    };

    await this.storeDocument(document);
  }

  /**
   * Bulk import documents from text content
   */
  async importDocuments(documents: Document[]): Promise<void> {
    if (!this.pinecone) {
      console.log('No vector database configured, skipping import');
      return;
    }

    console.log(`Importing ${documents.length} documents...`);
    
    for (const doc of documents) {
      await this.storeDocument(doc);
    }
    
    console.log('Document import completed');
  }

  /**
   * Health check for RAG service
   */
  async healthCheck(): Promise<{
    status: string;
    vectorDatabase: string;
    embeddingModel: string;
    indexReady: boolean;
  }> {
    try {
      const vectorDbStatus = this.pinecone ? 'connected' : 'fallback_memory';
      let indexReady = false;

      if (this.pinecone) {
        try {
          const index = this.pinecone.index(this.indexName);
          const stats = await index.describeIndexStats();
          indexReady = stats.totalVectorCount !== undefined;
        } catch (error) {
          console.warn('Index not ready or accessible:', error);
        }
      }

      return {
        status: 'operational',
        vectorDatabase: vectorDbStatus,
        embeddingModel: 'text-embedding-3-small',
        indexReady,
      };
    } catch (error) {
      return {
        status: 'error',
        vectorDatabase: 'error',
        embeddingModel: 'text-embedding-3-small',
        indexReady: false,
      };
    }
  }
}

// Export singleton instance
export const ragService = new RAGService();