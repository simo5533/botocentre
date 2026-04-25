/**
 * Verify Attestation Endpoint
 * 
 * Public endpoint to verify attestation authenticity
 * Used by QR code scanning
 */

import { type NextRequest } from "next/server"
import { prisma } from "@/lib/db"
import { attestationIdSchema } from "@/lib/validations"
import { NotFoundError, ValidationError } from "@/lib/errors"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // Validate attestation ID
    const validationResult = attestationIdSchema.safeParse(id)
    if (!validationResult.success) {
      return errorResponse("ID d'attestation invalide", 400, "VALIDATION_ERROR")
    }

    const attestationId = validationResult.data

    // Fetch attestation with student data
    const attestation = await prisma.attestationRequest.findUnique({
      where: { id: attestationId },
      select: {
        id: true,
        studentId: true,
        status: true,
        createdAt: true,
        downloadUrl: true,
        student: {
          select: {
            firstName: true,
            lastName: true,
            filiere: true,
            annee: true,
          },
        },
      },
    })

    if (!attestation) {
      return errorResponse("Attestation non trouvée", 404, "NOT_FOUND")
    }

    // Check if attestation is valid (status must be TERMINEE)
    if (attestation.status !== "TERMINEE") {
      return errorResponse(
        "Cette attestation n'est pas encore disponible",
        400,
        "INVALID_STATUS"
      )
    }

    // Return verification result
    return successResponse({
      attestation: {
        id: attestation.id,
        studentName: `${attestation.student.firstName} ${attestation.student.lastName}`,
        filiere: attestation.student.filiere,
        annee: attestation.student.annee,
        createdAt: attestation.createdAt.toISOString(),
        status: attestation.status,
      },
      verified: true,
      verifiedAt: new Date().toISOString(),
    })
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError) {
      return errorResponse(error.message, error.statusCode, error.code)
    }
    logger.error("[attestations/verify] ERROR", error)
    return errorResponse("Erreur serveur", 500)
  }
}

