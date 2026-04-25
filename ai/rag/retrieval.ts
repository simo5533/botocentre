/**
 * RAG Retrieval Service
 *
 * Retrieves relevant chunks from knowledge base using semantic search
 */

import { prisma } from '@/lib/db'
import { logger } from '@/lib/logger'
import { generateEmbedding, cosineSimilarity, embeddingFromString } from './embeddings'
import { normalizeText } from '@/lib/text-utils'
import { recordRagRetrieval } from '@/lib/metrics/prometheus'

export interface RetrievedChunk {
  id: number
  content: string
  documentId: number
  documentTitle: string
  documentCategory: string
  documentSource?: string
  chunkIndex: number
  score: number
  metadata?: Record<string, any>
}

export interface RetrievalOptions {
  limit?: number
  minScore?: number
  category?: string
  useHybridSearch?: boolean // Combine semantic + keyword search
}

const DEFAULT_LIMIT = 5
const DEFAULT_MIN_SCORE = 0.5

/**
 * Retrieve relevant chunks using semantic search
 */
export async function retrieveChunks(
  query: string,
  options: RetrievalOptions = {}
): Promise<RetrievedChunk[]> {
  const {
    limit = DEFAULT_LIMIT,
    minScore = DEFAULT_MIN_SCORE,
    category,
    useHybridSearch = true,
  } = options

  const startTime = Date.now()

  try {
    // Generate query embedding
    let queryEmbedding: number[] | null = null
    try {
      queryEmbedding = await generateEmbedding(query)
    } catch (error) {
      logger.warn('[RAG] Failed to generate query embedding, using keyword search only', {
        error: error instanceof Error ? error.message : String(error),
      })
    }

    // Build where clause
    const where: any = {}
    if (category) {
      where.document = { category }
    }

    // OPTIMIZATION: Limit chunks loaded to top 100 most recent for performance
    // This prevents loading thousands of chunks when only a few are needed
    const chunks = await prisma.knowledgeChunk.findMany({
      where: {
        ...where,
        embedding: { not: null },
      },
      include: {
        document: {
          select: {
            id: true,
            title: true,
            category: true,
            source: true,
          },
        },
      },
      orderBy: { id: 'desc' }, // Most recent first
      take: 100, // Limit to 100 chunks max for performance
    })

    if (chunks.length === 0) {
      logger.warn('[RAG] No chunks with embeddings found')
      return []
    }

    // Calculate similarity scores
    const scoredChunks = chunks
      .map(chunk => {
        let semanticScore = 0

        if (queryEmbedding && chunk.embedding) {
          try {
            const chunkEmbedding = embeddingFromString(chunk.embedding)
            semanticScore = cosineSimilarity(queryEmbedding, chunkEmbedding)
          } catch (error) {
            logger.warn(`[RAG] Error calculating similarity for chunk ${chunk.id}`, {
              error: error instanceof Error ? error.message : String(error),
            })
          }
        }

        // Hybrid search: combine semantic + keyword matching
        let keywordScore = 0
        if (useHybridSearch) {
          const normalizedQuery = normalizeText(query)
          const normalizedContent = normalizeText(chunk.content)

          // Simple keyword matching
          const queryWords = normalizedQuery.split(/\s+/)
          const contentWords = normalizedContent.split(/\s+/)
          const matches = queryWords.filter(word => contentWords.includes(word)).length
          keywordScore = matches / Math.max(queryWords.length, 1)
        }

        // Combine scores (weighted: 70% semantic, 30% keyword)
        const finalScore = queryEmbedding ? semanticScore * 0.7 + keywordScore * 0.3 : keywordScore

        return {
          id: chunk.id,
          content: chunk.content,
          documentId: chunk.document.id,
          documentTitle: chunk.document.title,
          documentCategory: chunk.document.category,
          documentSource: chunk.document.source || undefined,
          chunkIndex: chunk.chunkIndex,
          score: finalScore,
          metadata: chunk.metadata ? JSON.parse(chunk.metadata) : undefined,
        }
      })
      .filter(chunk => chunk.score >= minScore)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)

    logger.debug(
      `[RAG] Retrieved ${scoredChunks.length} chunks for query: ${query.substring(0, 50)}`
    )

    // Record metrics
    const duration = Date.now() - startTime
    recordRagRetrieval(duration, 'success')

    return scoredChunks
  } catch (error) {
    logger.error('[RAG] Error retrieving chunks', error)

    // Record metrics for failure
    const duration = Date.now() - startTime
    recordRagRetrieval(duration, 'failure')

    return []
  }
}

/**
 * Format retrieved chunks for use in AI context
 */
export function formatChunksForContext(chunks: RetrievedChunk[]): string {
  if (chunks.length === 0) {
    return ''
  }

  const sections = chunks.map((chunk, index) => {
    const source = chunk.documentSource
      ? ` (Source: ${chunk.documentSource})`
      : ` (Document: ${chunk.documentTitle})`

    return `[${index + 1}] ${chunk.content}${source}`
  })

  return `=== KNOWLEDGE BASE CONTEXT ===\n${sections.join('\n\n')}\n\n`
}

/**
 * Generate citations from retrieved chunks
 */
export function generateCitations(chunks: RetrievedChunk[]): Array<{
  index: number
  title: string
  source?: string
  category: string
}> {
  return chunks.map((chunk, index) => ({
    index: index + 1,
    title: chunk.documentTitle,
    source: chunk.documentSource,
    category: chunk.documentCategory,
  }))
}
