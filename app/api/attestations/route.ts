import { type NextRequest } from "next/server"
import { prisma } from "@/database/db"
import { requireAuth } from "@/lib/auth"
import { attestationRequestSchema, studentIdSchema } from "@/lib/validations"
import { NotFoundError, ValidationError } from "@/lib/errors"
import { successResponse, errorResponse } from "@/lib/api-response"
import { getCached, setCached, deleteCachedPattern } from "@/lib/redis"
import { logDataAccess } from "@/lib/audit"
import { getRequestMetadata } from "@/lib/api/request-helpers"
import { logger } from "@/lib/logger"
import { rateLimitMiddleware, createRateLimitHeaders } from "@/lib/rate-limit-unified"

export type PaginatedAttestations = {
  attestations: Array<{
    id: number
    studentId: number
    createdAt: string
    status: string
    downloadUrl: string | null
  }>
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
    hasMore: boolean
  }
}

export async function GET(req: NextRequest) {
  try {
    // Get authenticated student
    const payload = await requireAuth()
    const authenticatedStudentId = payload.studentId

    // Get query parameters
    const studentIdParam = req.nextUrl.searchParams.get("studentId")
    const pageParam = req.nextUrl.searchParams.get("page")
    const pageSizeParam = req.nextUrl.searchParams.get("pageSize")

    // Use authenticated student ID or validate provided one
    let studentId = authenticatedStudentId
    if (studentIdParam) {
      const validationResult = studentIdSchema.safeParse(studentIdParam)
      if (!validationResult.success) {
        throw new ValidationError("ID étudiant invalide")
      }
      // Ensure users can only access their own attestations
      if (validationResult.data !== authenticatedStudentId) {
        throw new ValidationError("Vous ne pouvez accéder qu'à vos propres attestations")
      }
      studentId = validationResult.data
    }

    // Pagination parameters
    const page = pageParam ? Math.max(1, parseInt(pageParam, 10)) : 1
    const pageSize = pageSizeParam
      ? Math.min(100, Math.max(1, parseInt(pageSizeParam, 10)))
      : 20 // Default: 20 attestations per page
    const skip = (page - 1) * pageSize

    // Check cache first
    const cacheKey = `attestations:${studentId}:${page}:${pageSize}`
    const cached = await getCached<PaginatedAttestations>(cacheKey)
    
    if (cached) {
      return successResponse<PaginatedAttestations>(cached)
    }

    // OPTIMIZATION: requireAuth() a déjà vérifié que l'étudiant existe via JWT
    // Pas besoin de re-vérifier ici (évite une requête DB inutile)

    // Get paginated attestations with optimized select and count in transaction
    const [attestations, totalAttestations] = await prisma.$transaction([
      prisma.attestationRequest.findMany({
        where: { studentId },
        select: {
          id: true,
          studentId: true,
          createdAt: true,
          status: true,
          downloadUrl: true,
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: pageSize,
      }),
      prisma.attestationRequest.count({ where: { studentId } }),
    ])

    const totalPages = Math.ceil(totalAttestations / pageSize)

    const response: PaginatedAttestations = {
      attestations: attestations.map((att) => ({
        id: att.id,
        studentId: att.studentId,
        createdAt: att.createdAt.toISOString(),
        status: att.status,
        downloadUrl: att.downloadUrl,
      })),
      pagination: {
        page,
        pageSize,
        total: totalAttestations,
        totalPages,
        hasMore: page < totalPages,
      },
    }

    // Cache for 5 minutes
    await setCached(cacheKey, response, 300)

    return successResponse<PaginatedAttestations>(response)
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError) {
      return errorResponse(error.message, error.statusCode, error.code)
    }
    logger.error("[attestations] ERROR fetching", error)
    return errorResponse("Erreur serveur", 500)
  }
}

export async function POST(req: NextRequest) {
  try {
    // Get authenticated student
    const payload = await requireAuth()
    const authenticatedStudentId = payload.studentId

    // Rate limiting for attestations endpoint (5 requests per minute)
    const rateLimitResult = await rateLimitMiddleware(req, authenticatedStudentId)
    if (!rateLimitResult.allowed) {
      const headers = createRateLimitHeaders(rateLimitResult)
      return errorResponse(
        'Trop de requêtes. Veuillez patienter.',
        429,
        'RATE_LIMIT_EXCEEDED',
        undefined,
        headers
      )
    }

    // SECURITY: Get studentId from JWT, not from client body
    // Body is intentionally not used - studentId comes from JWT

    // Validate input with Zod (studentId is injected from JWT)
    const validationResult = attestationRequestSchema.safeParse({
      studentId: authenticatedStudentId, // Always use authenticated student ID
    })

    if (!validationResult.success) {
      const fields: Record<string, string[]> = {}
      validationResult.error.errors.forEach((err) => {
        const path = err.path.join('.')
        if (!fields[path]) fields[path] = []
        fields[path].push(err.message)
      })
      return errorResponse("Validation échouée", 400, "VALIDATION_ERROR", fields)
    }

    const { studentId } = validationResult.data

    // OPTIMIZATION: requireAuth() a déjà vérifié que l'étudiant existe via JWT
    // Pas besoin de re-vérifier ici (évite une requête DB inutile)
    // Si le JWT est valide, l'étudiant existe forcément

    // Create attestation request with status EN_COURS (will be updated after PDF generation)
    const newAttestation = await prisma.attestationRequest.create({
      data: {
        studentId,
        status: "EN_COURS", // Will be updated to TERMINEE after PDF generation
        downloadUrl: null, // Will be set after PDF generation
      },
      select: {
        id: true,
        studentId: true,
        createdAt: true,
        status: true,
        downloadUrl: true,
      },
    })

    // Generate PDF asynchronously (don't block the response)
    // Import here to avoid circular dependencies
    const { generateAndStoreAttestation } = await import('@/lib/pdf-generator')
    const { storeFile } = await import('@/lib/storage')

    // Generate PDF in background (fire and forget for better UX)
    generateAndStoreAttestation(newAttestation.id)
      .then(async ({ pdfBytes, filePath }) => {
        // Store the PDF file
        await storeFile(filePath, pdfBytes)
        logger.info(`[attestations] PDF generated and stored for attestation ${newAttestation.id}`)
      })
      .catch((error) => {
        logger.error(`[attestations] Failed to generate PDF for attestation ${newAttestation.id}`, error)
        // Update status to indicate failure (optional)
        prisma.attestationRequest.update({
          where: { id: newAttestation.id },
          data: { status: "ANNULEE" },
        }).catch((err) => {
          logger.error('[attestations] Failed to update attestation status', err)
        })
      })

    // Invalidate cache for this student's attestations
    await deleteCachedPattern(`attestations:${studentId}:*`)

    // Get request metadata for audit
    const metadata = getRequestMetadata(req)
    
    // Log data access
    await logDataAccess(
      'STUDENT',
      studentId,
      'ATTESTATIONS',
      'CREATE',
      newAttestation.id,
      { attestationId: newAttestation.id },
      metadata.ipAddress || undefined,
      metadata.userAgent || undefined,
      metadata.requestId
    )

    return successResponse({
      attestation: {
        ...newAttestation,
        createdAt: newAttestation.createdAt.toISOString(),
      },
      message: "Attestation générée avec succès",
    })
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError) {
      return errorResponse(error.message, error.statusCode, error.code)
    }
    logger.error("[attestations] ERROR creating", error)
    return errorResponse("Erreur serveur", 500)
  }
}
