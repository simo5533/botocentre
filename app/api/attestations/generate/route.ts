import { type NextRequest } from "next/server"
import { prisma } from "@/lib/db"
import { requireAuth } from "@/lib/auth"
import { attestationRequestSchema } from "@/lib/validations"
import { NotFoundError, ValidationError, AuthorizationError } from "@/lib/errors"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logDataAccess } from "@/lib/audit"
import { logger } from "@/lib/logger"

// TODO: PHASE 3 - Connect to Python FastAPI backend for PDF generation
// This endpoint should:
// 1. Receive studentId (from authenticated user)
// 2. Call Python backend with student data
// 3. Generate PDF using ReportLab or similar
// 4. Return PDF buffer or downloadable URL

export async function POST(req: NextRequest) {
  try {
    // Get authenticated student - SECURITY: Always use authenticated student ID
    const payload = await requireAuth()
    const authenticatedStudentId = payload.studentId

    // SECURITY: Get studentId from JWT, not from client body
    // Body can be empty - we use authenticated student ID
    // Note: Body is intentionally not used - studentId comes from JWT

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

    // SECURITY: Ensure user can only generate attestations for themselves
    if (studentId !== authenticatedStudentId) {
      throw new AuthorizationError("Vous ne pouvez générer que vos propres attestations")
    }

    // OPTIMIZATION: requireAuth() a déjà vérifié que l'étudiant existe via JWT
    // Pas besoin de re-vérifier ici (évite une requête DB inutile)

    // Create attestation request
    // Note: In Phase 3, this would call a Python FastAPI backend to generate the actual PDF
    const newAttestation = await prisma.attestationRequest.create({
      data: {
        studentId,
        status: "TERMINEE", // Use uppercase for consistency
        downloadUrl: `/attestations/attestation-${Date.now()}.pdf`,
      },
      select: {
        id: true,
        studentId: true,
        createdAt: true,
        status: true,
        downloadUrl: true,
      },
    })

    // Log data access
    await logDataAccess(
      studentId,
      'ATTESTATIONS',
      'CREATE',
      { attestationId: newAttestation.id, endpoint: 'generate' },
      req.headers.get('x-forwarded-for') || undefined,
      req.headers.get('user-agent') || undefined
    )

    return successResponse({
      attestation: {
        ...newAttestation,
        createdAt: newAttestation.createdAt.toISOString(),
      },
      downloadUrl: newAttestation.downloadUrl,
    })
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError || error instanceof AuthorizationError) {
      return errorResponse(error.message, error.statusCode, error.code)
    }
    logger.error("[attestations/generate] ERROR", error)
    return errorResponse("Erreur serveur", 500)
  }
}
