/**
 * Text Chunking Service
 *
 * Splits documents into chunks for embedding and retrieval
 */

// Logger not used in this file
// import { logger } from '@/lib/logger'

export interface Chunk {
  content: string
  index: number
  metadata?: {
    startChar?: number
    endChar?: number
    section?: string
  }
}

export interface ChunkingOptions {
  chunkSize?: number // Max characters per chunk
  chunkOverlap?: number // Overlap between chunks
  separator?: string // Text separator (e.g., '\n\n')
}

const DEFAULT_CHUNK_SIZE = 1000
const DEFAULT_CHUNK_OVERLAP = 200
const DEFAULT_SEPARATOR = '\n\n'

/**
 * Split text into chunks
 */
export function chunkText(text: string, options: ChunkingOptions = {}): Chunk[] {
  const {
    chunkSize = DEFAULT_CHUNK_SIZE,
    chunkOverlap = DEFAULT_CHUNK_OVERLAP,
    separator = DEFAULT_SEPARATOR,
  } = options

  const chunks: Chunk[] = []

  // First, try to split by separator (paragraphs, sections, etc.)
  const sections = text.split(separator).filter(s => s.trim().length > 0)

  let currentChunk = ''
  let chunkIndex = 0
  let startChar = 0

  for (const section of sections) {
    const sectionWithSeparator = section + separator

    // If adding this section would exceed chunk size, save current chunk
    if (currentChunk.length + sectionWithSeparator.length > chunkSize && currentChunk.length > 0) {
      chunks.push({
        content: currentChunk.trim(),
        index: chunkIndex++,
        metadata: {
          startChar,
          endChar: startChar + currentChunk.length,
        },
      })

      // Start new chunk with overlap
      const overlap = currentChunk.slice(-chunkOverlap)
      currentChunk = overlap + sectionWithSeparator
      startChar += currentChunk.length - overlap.length - sectionWithSeparator.length
    } else {
      currentChunk += sectionWithSeparator
    }
  }

  // Add remaining chunk
  if (currentChunk.trim().length > 0) {
    chunks.push({
      content: currentChunk.trim(),
      index: chunkIndex,
      metadata: {
        startChar,
        endChar: startChar + currentChunk.length,
      },
    })
  }

  // If no chunks created (text is shorter than chunk size), create single chunk
  if (chunks.length === 0) {
    chunks.push({
      content: text.trim(),
      index: 0,
      metadata: {
        startChar: 0,
        endChar: text.length,
      },
    })
  }

  return chunks
}

/**
 * Chunk text with smart splitting (preserves context)
 */
export function smartChunkText(text: string, options: ChunkingOptions = {}): Chunk[] {
  const { chunkSize = DEFAULT_CHUNK_SIZE, chunkOverlap = DEFAULT_CHUNK_OVERLAP } = options

  // Try to split by paragraphs first
  let chunks = chunkText(text, { chunkSize, chunkOverlap, separator: '\n\n' })

  // If chunks are still too large, split by sentences
  const finalChunks: Chunk[] = []
  for (const chunk of chunks) {
    if (chunk.content.length > chunkSize) {
      const sentenceChunks = chunkText(chunk.content, {
        chunkSize,
        chunkOverlap,
        separator: '. ',
      })
      finalChunks.push(...sentenceChunks)
    } else {
      finalChunks.push(chunk)
    }
  }

  return finalChunks
}
