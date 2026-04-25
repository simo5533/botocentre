/**
 * Emploi du temps de l'étudiant connecté (sa classe)
 * GET: Liste des créneaux de la classe de l'étudiant
 */

import { type NextRequest } from "next/server"
import { requireAuth } from "@/lib/auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

export async function GET(_req: NextRequest) {
  try {
    const payload = await requireAuth()
    const student = await prisma.student.findUnique({
      where: { id: payload.studentId },
      select: { classId: true, classe: { select: { name: true } } },
    })
    if (!student) return errorResponse("Étudiant non trouvé", 404)
    if (student.classId == null) {
      return successResponse({ slots: [], className: null })
    }
    const slots = await prisma.classScheduleSlot.findMany({
      where: { classId: student.classId },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    })
    return successResponse({
      slots,
      className: student.classe?.name ?? null,
    })
  } catch (error) {
    logger.error("[student/schedule] GET Error", { error })
    return errorResponse("Erreur lors de la récupération de l'emploi du temps", 500)
  }
}
