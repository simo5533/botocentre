/**
 * Admin Attestation Detail API Route
 * 
 * PATCH: Update attestation status
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/lib/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { z } from "zod"
import { logDataAccess } from "@/lib/audit"
import { getRequestMetadata } from "@/lib/api/request-helpers"

const updateAttestationSchema = z.object({
  status: z.enum(['EN_COURS', 'TERMINEE', 'ANNULEE']),
  downloadUrl: z.string().url().optional(),
})

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const admin = await requireAdmin()

    const id = parseInt(params.id, 10)
    if (isNaN(id)) {
      return errorResponse('ID invalide', 400, 'INVALID_ID')
    }

    const body = await req.json()
    const validationResult = updateAttestationSchema.safeParse(body)

    if (!validationResult.success) {
      const fields: Record<string, string[]> = {}
      validationResult.error.errors.forEach((err: { path: (string | number)[]; message: string }) => {
        const path = err.path.join('.')
        if (!fields[path]) fields[path] = []
        fields[path].push(err.message)
      })
      return errorResponse('Validation échouée', 400, 'VALIDATION_ERROR', fields)
    }

    const { status, downloadUrl } = validationResult.data

    // Check if attestation exists
    const existing = await prisma.attestationRequest.findUnique({
      where: { id },
      select: {
        id: true,
        studentId: true,
      },
    })

    if (!existing) {
      return errorResponse('Attestation non trouvée', 404, 'ATTESTATION_NOT_FOUND')
    }

    // Update attestation
    const attestation = await prisma.attestationRequest.update({
      where: { id },
      data: {
        status,
        ...(downloadUrl && { downloadUrl }),
      },
      select: {
        id: true,
        status: true,
        downloadUrl: true,
        createdAt: true,
        updatedAt: true,
        student: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    })

    logger.info('[admin/attestations/[id]] Attestation updated', { attestationId: id, status })

    // Log audit event
    const metadata = getRequestMetadata(req)
    logDataAccess(
      'ADMIN',
      admin.adminId,
      'ATTESTATION_REQUEST',
      'UPDATE',
      id,
      { status, studentId: existing.studentId },
      metadata.ipAddress || undefined,
      metadata.userAgent || undefined,
      metadata.requestId
    ).catch((err: unknown) => {
      logger.error('[admin/attestations/[id]] Failed to log audit', { error: err })
    })

    return successResponse({ attestation })
  } catch (error) {
    logger.error('[admin/attestations/[id]] PATCH Error', {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    return errorResponse('Erreur lors de la mise à jour de l\'attestation', 500)
  }
}

