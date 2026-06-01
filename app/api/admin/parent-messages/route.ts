/**
 * Liste des communications parents et rapports professeur (admin).
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

export async function GET(_req: NextRequest) {
  try {
    await requireAdmin()
    const [complaints, reports] = await Promise.all([
      prisma.parentComplaint.findMany({
        orderBy: { createdAt: "desc" },
        take: 80,
        include: {
          parent: { select: { id: true, email: true, firstName: true, lastName: true } },
          student: { select: { id: true, firstName: true, lastName: true, email: true } },
        },
      }),
      prisma.professorStudentReport.findMany({
        orderBy: { createdAt: "desc" },
        take: 80,
        include: {
          professor: { select: { id: true, email: true, firstName: true, lastName: true } },
          student: { select: { id: true, firstName: true, lastName: true, email: true } },
          classe: { select: { id: true, name: true } },
        },
      }),
    ])

    return successResponse({
      complaints: complaints.map((c) => ({
        id: c.id,
        subject: c.subject,
        message: c.message,
        status: c.status,
        createdAt: c.createdAt.toISOString(),
        parent: c.parent,
        student: c.student,
      })),
      reports: reports.map((r) => ({
        id: r.id,
        isClassWide: r.isClassWide,
        summaryLine: r.summaryLine,
        body: r.body,
        createdAt: r.createdAt.toISOString(),
        professor: r.professor,
        student: r.student,
        classe: r.classe,
      })),
    })
  } catch (e) {
    logger.error("[admin/parent-messages] GET", { error: e })
    return errorResponse("Erreur lors du chargement", 500)
  }
}
