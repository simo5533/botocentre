/**
 * Embeddings Service
 * 
 * Generates embeddings for text using OpenAI or local models
 */

import { openai } from '../openai'
import { logger } from '../logger'

export interface EmbeddingOptions {
  model?: 'text-embedding-3-small' | 'text-embedding-3-large' | 'text-embedding-ada-002'
  dimensions?: number
}

/**
 * Generate embeddings using OpenAI
 */
export async function generateEmbedding(
  text: string,
  options: EmbeddingOptions = {}
): Promise<number[]> {
  const {
    model = 'text-embedding-3-small',
    dimensions = 1536,
  } = options

  try {
    if (!openai) {
      throw new Error('OpenAI client not available')
    }

    const response = await openai.embeddings.create({
      model,
      input: text,
      dimensions: dimensions === 1536 ? undefined : dimensions, // Only specify if not default
    })

    return response.data[0].embedding
  } catch (error) {
    logger.error('[RAG] Error generating embedding', error)
    throw new Error('Failed to generate embedding')
  }
}

/**
 * Generate embeddings for multiple texts (batch)
 */
export async function generateEmbeddings(
  texts: string[],
  options: EmbeddingOptions = {}
): Promise<number[][]> {
  const {
    model = 'text-embedding-3-small',
    dimensions = 1536,
  } = options

  try {
    if (!openai) {
      throw new Error('OpenAI client not available')
    }

    // OpenAI supports batch embeddings
    const response = await openai.embeddings.create({
      model,
      input: texts,
      dimensions: dimensions === 1536 ? undefined : dimensions,
    })

    return response.data.map((item) => item.embedding)
  } catch (error) {
    logger.error('[RAG] Error generating batch embeddings', error)
    throw new Error('Failed to generate embeddings')
  }
}

/**
 * Calculate cosine similarity between two embeddings
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error('Embeddings must have the same dimension')
  }

  let dotProduct = 0
  let normA = 0
  let normB = 0

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i]
    normA += a[i] * a[i]
    normB += b[i] * b[i]
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB)
  if (denominator === 0) return 0

  return dotProduct / denominator
}

/**
 * Store embedding as JSON string (for SQLite compatibility)
 */
export function embeddingToString(embedding: number[]): string {
  return JSON.stringify(embedding)
}

/**
 * Parse embedding from JSON string
 */
export function embeddingFromString(embeddingStr: string): number[] {
  try {
    return JSON.parse(embeddingStr)
  } catch (error) {
    logger.error('[RAG] Error parsing embedding string', error)
    throw new Error('Invalid embedding format')
  }
}

