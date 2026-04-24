/**
 * RAG Ingestion Service
 * 
 * Processes and ingests documents into the knowledge base
 */

import { prisma } from '../db'
import { logger } from '../logger'
import { chunkText, smartChunkText } from './chunking'
import { generateEmbeddings, embeddingToString } from './embeddings'

export interface DocumentInput {
  title: string
  content: string
  category: string
  source?: string
  metadata?: Record<string, any>
}

export interface IngestionResult {
  documentId: number
  chunksCreated: number
  success: boolean
  error?: string
}

/**
 * Ingest a document into the knowledge base
 */
export async function ingestDocument(
  input: DocumentInput,
  options: {
    useSmartChunking?: boolean
    generateEmbeddings?: boolean
  } = {}
): Promise<IngestionResult> {
  const {
    useSmartChunking = true,
    generateEmbeddings: shouldGenerateEmbeddings = true,
  } = options

  try {
    // Create document
    const document = await prisma.knowledgeDocument.create({
      data: {
        title: input.title,
        content: input.content,
        category: input.category,
        source: input.source,
        metadata: input.metadata ? JSON.stringify(input.metadata) : null,
      },
    })

    // Chunk the document
    const chunks = useSmartChunking
      ? smartChunkText(input.content)
      : chunkText(input.content)

    // Generate embeddings if enabled and OpenAI is available
    let embeddings: number[][] = []
    if (shouldGenerateEmbeddings) {
      try {
        const chunkTexts = chunks.map((c) => c.content)
        embeddings = await generateEmbeddings(chunkTexts)
      } catch (error) {
        logger.warn('[RAG] Failed to generate embeddings, continuing without them', {
          error: error instanceof Error ? error.message : String(error),
        })
        // Continue without embeddings (can be generated later)
      }
    }

    // Create chunks with embeddings
    const chunkData = chunks.map((chunk, index) => ({
      documentId: document.id,
      content: chunk.content,
      chunkIndex: chunk.index,
      embedding: embeddings[index] ? embeddingToString(embeddings[index]) : null,
      metadata: chunk.metadata ? JSON.stringify(chunk.metadata) : null,
    }))

    await prisma.knowledgeChunk.createMany({
      data: chunkData,
    })

    logger.info(`[RAG] Ingested document "${input.title}" with ${chunks.length} chunks`)

    return {
      documentId: document.id,
      chunksCreated: chunks.length,
      success: true,
    }
  } catch (error) {
    logger.error('[RAG] Error ingesting document', error)
    return {
      documentId: 0,
      chunksCreated: 0,
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * Ingest multiple documents (batch)
 */
export async function ingestDocuments(
  inputs: DocumentInput[],
  options: {
    useSmartChunking?: boolean
    generateEmbeddings?: boolean
  } = {}
): Promise<IngestionResult[]> {
  const results: IngestionResult[] = []

  for (const input of inputs) {
    const result = await ingestDocument(input, options)
    results.push(result)
  }

  return results
}

/**
 * Re-generate embeddings for existing chunks (useful if embeddings were not generated initially)
 */
export async function regenerateEmbeddings(documentId?: number): Promise<number> {
  try {
    const where = documentId ? { documentId } : { embedding: null }

    const chunks = await prisma.knowledgeChunk.findMany({
      where,
      include: {
        document: true,
      },
    })

    if (chunks.length === 0) {
      return 0
    }

    const chunkTexts = chunks.map((c) => c.content)
    const embeddings = await generateEmbeddings(chunkTexts)

    // Update chunks with embeddings
    let updated = 0
    for (let i = 0; i < chunks.length; i++) {
      await prisma.knowledgeChunk.update({
        where: { id: chunks[i].id },
        data: {
          embedding: embeddingToString(embeddings[i]),
        },
      })
      updated++
    }

    logger.info(`[RAG] Regenerated ${updated} embeddings`)
    return updated
  } catch (error) {
    logger.error('[RAG] Error regenerating embeddings', error)
    throw error
  }
}

