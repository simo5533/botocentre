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
import { fetchPaymentsRecap } from "@/lib/payments-recap"

function currentYearMonth(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
}

export async function GET(_req: NextRequest) {
  try {
    await requireAdmin()

    const yearMonth = currentYearMonth()

    const [
      totalStudents,
      totalAttestations,
      pendingAttestations,
      completedAttestations,
      totalMessages,
      paymentRecap,
    ] = await Promise.all([
      prisma.student.count(),
      prisma.attestationRequest.count(),
      prisma.attestationRequest.count({ where: { status: "EN_COURS" } }),
      prisma.attestationRequest.count({ where: { status: "TERMINEE" } }),
      prisma.chatMessage.count(),
      fetchPaymentsRecap(yearMonth).catch(() => null),
    ])

    const paidThisMonth = paymentRecap?.summary.paidThisMonthCount ?? 0
    const unpaidThisMonth = Math.max(
      0,
      (paymentRecap?.summary.studentCount ?? totalStudents) - paidThisMonth
    )

    return successResponse({
      totalStudents,
      totalAttestations,
      pendingAttestations,
      completedAttestations,
      totalMessages,
      yearMonth,
      paidThisMonth,
      unpaidThisMonth,
    })
  } catch (error) {
    logger.error('[admin/stats] Error', {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    return errorResponse('Erreur lors de la récupération des statistiques', 500)
  }
}
