/**
 * Admin Stats API Route
 * 
 * Returns dashboard statistics
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

export async function GET(_req: NextRequest) {
  try {
    await requireAdmin()

    // Get stats in parallel
    const [
      totalStudents,
      totalAttestations,
      pendingAttestations,
      completedAttestations,
      totalMessages,
    ] = await Promise.all([
      prisma.student.count(),
      prisma.attestationRequest.count(),
      prisma.attestationRequest.count({ where: { status: 'EN_COURS' } }),
      prisma.attestationRequest.count({ where: { status: 'TERMINEE' } }),
      prisma.chatMessage.count(),
    ])

    return successResponse({
      totalStudents,
      totalAttestations,
      pendingAttestations,
      completedAttestations,
      totalMessages,
    })
  } catch (error) {
    logger.error('[admin/stats] Error', {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    return errorResponse('Erreur lors de la récupération des statistiques', 500)
  }
}
