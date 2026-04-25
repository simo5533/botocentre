/**
 * Emploi du temps du professeur connecté (créneaux où il est assigné)
 */

import { type NextRequest } from "next/server"
import { requireProfessor } from "@/lib/prof-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

export async function GET(_req: NextRequest) {
  try {
    const payload = await requireProfessor()
    const slots = await prisma.classScheduleSlot.findMany({
      where: { professorId: payload.adminId },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
      include: {
        classe: { select: { id: true, name: true, annee: true } },
      },
    })
    return successResponse(slots)
  } catch (e) {
    logger.error("[prof/schedule] GET Error", { error: e })
    return errorResponse("Erreur lors de la récupération de l'emploi du temps", 500)
  }
}
