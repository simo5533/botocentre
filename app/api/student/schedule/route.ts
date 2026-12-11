/**
 * Emploi du temps de l'étudiant connecté (sa classe)
 * GET: Liste des créneaux de la classe de l'étudiant
 */

import { type NextRequest } from "next/server"
import { requireAuth } from "@/lib/auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { scheduleSlotsForStudent } from "@/lib/subjects/groups"

export async function GET(_req: NextRequest) {
  try {
    const payload = await requireAuth()
    const student = await prisma.student.findUnique({
      where: { id: payload.studentId },
      select: { id: true },
    })
    if (!student) return errorResponse("Étudiant non trouvé", 404)
    const personal = await scheduleSlotsForStudent(payload.studentId)
    const className =
      personal.subjects.length > 0
        ? personal.subjects.join(" · ")
        : [...new Set(personal.slots.map((slot) => slot.className))].join(" · ") || null
    return successResponse({
      slots: personal.slots,
      subjects: personal.subjects,
      className,
    })
  } catch (error) {
    logger.error("[student/schedule] GET Error", { error })
    return errorResponse("Erreur lors de la récupération de l'emploi du temps", 500)
  }
}
