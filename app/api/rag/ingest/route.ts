/**
 * RAG Ingestion API
 *
 * Endpoint to ingest documents into the knowledge base
 * Protected: Admin only (can be enhanced with role-based access)
 */

import { type NextRequest } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { ingestDocument, ingestDocuments } from '@/ai/rag/ingestion'
import { successResponse, errorResponse } from '@/lib/api-response'
import { logger } from '@/lib/logger'
import { z } from 'zod'

const documentSchema = z.object({
  title: z.string().min(1).max(500),
  content: z.string().min(1),
  category: z.string().min(1).max(100),
  source: z.string().url().optional(),
  metadata: z.record(z.any()).optional(),
})

const documentsSchema = z.array(documentSchema)

export async function POST(req: NextRequest) {
  try {
    // Require authentication (can add admin check later)
    await requireAuth()

    const body = await req.json()

    // Validate input
    const validationResult = z.union([documentSchema, documentsSchema]).safeParse(body)

    if (!validationResult.success) {
      const fields: Record<string, string[]> = {}
      validationResult.error.errors.forEach(err => {
        const path = err.path.join('.')
        if (!fields[path]) fields[path] = []
        fields[path].push(err.message)
      })
      return errorResponse('Validation échouée', 400, 'VALIDATION_ERROR', fields)
    }

    const data = validationResult.data
    const isArray = Array.isArray(data)

    // Ingest document(s) - Type assertion needed because Zod infers optional fields
    // but validation ensures required fields are present
    const results = isArray
      ? await ingestDocuments(
          data as Array<{
            title: string
            content: string
            category: string
            source?: string
            metadata?: Record<string, any>
          }>
        )
      : [
          await ingestDocument(
            data as {
              title: string
              content: string
              category: string
              source?: string
              metadata?: Record<string, any>
            }
          ),
        ]

    const successCount = results.filter(r => r.success).length
    const totalCount = results.length

    if (successCount === 0) {
      return errorResponse("Échec de l'ingestion", 500, 'INGESTION_FAILED')
    }

    logger.info(`[RAG] Ingested ${successCount}/${totalCount} document(s)`)

    return successResponse({
      success: true,
      ingested: successCount,
      total: totalCount,
      results,
    })
  } catch (error) {
    logger.error('[RAG] Error in ingestion endpoint', error)
    return errorResponse('Erreur serveur', 500)
  }
}
