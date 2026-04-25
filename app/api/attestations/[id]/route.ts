import { type NextRequest } from "next/server"
import { prisma } from "@/lib/db"
import { requireAuth } from "@/lib/auth"
import { attestationIdSchema } from "@/lib/validations"
import { NotFoundError, ValidationError, AuthorizationError } from "@/lib/errors"
import { successResponse, errorResponse } from "@/lib/api-response"
import { deleteCachedPattern } from "@/lib/redis"
import { logDataAccess } from "@/lib/audit"
import { logger } from "@/lib/logger"

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Get authenticated student
    const payload = await requireAuth()
    const authenticatedStudentId = payload.studentId

    const { id } = await params

    // Validate attestation ID
    const validationResult = attestationIdSchema.safeParse(id)
    if (!validationResult.success) {
      throw new ValidationError("ID d'attestation invalide")
    }

    const attestationId = validationResult.data

    // Get attestation to verify ownership
    const attestation = await prisma.attestationRequest.findUnique({
      where: { id: attestationId },
      select: {
        id: true,
        studentId: true,
      },
    })

    if (!attestation) {
      throw new NotFoundError("Attestation")
    }

    // SECURITY: Ensure user can only delete their own attestations
    if (attestation.studentId !== authenticatedStudentId) {
      throw new AuthorizationError("Vous ne pouvez supprimer que vos propres attestations")
    }

    // Delete the attestation
    await prisma.attestationRequest.delete({
      where: { id: attestationId },
    })

    // Invalidate cache for this student's attestations
    await deleteCachedPattern(`attestations:${authenticatedStudentId}:*`)

    // Log data access
    await logDataAccess(
      'STUDENT',
      authenticatedStudentId,
      'ATTESTATION_REQUEST',
      'DELETE',
      attestationId,
      { attestationId },
      req.headers.get('x-forwarded-for') || undefined,
      req.headers.get('user-agent') || undefined
    )

    return successResponse({
      message: "Attestation supprimée avec succès",
    })
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError || error instanceof AuthorizationError) {
      return errorResponse(error.message, error.statusCode, error.code)
    }
    logger.error("[attestations] ERROR deleting", error)
    return errorResponse("Erreur serveur", 500)
  }
}

