import { rosterForClasses } from "@/lib/subjects/groups"
/**
 * Classes (groupes) du professeur avec liste des étudiants
 * Retourne les classes où le professeur a au moins un créneau, avec les étudiants de chaque classe.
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
      select: { classId: true },
      distinct: ["classId"],
    })
    const classIds = slots.map((s) => s.classId)
    if (classIds.length === 0) {
      return successResponse([])
    }
    const classes = await prisma.classe.findMany({
      where: { id: { in: classIds } },
      include: {
        students: {
          select: { id: true, firstName: true, lastName: true, email: true, registrationNumber: true },
          orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
        },
      },
      orderBy: { name: "asc" },
    })
    const roster = await rosterForClasses(classIds)
    return successResponse(classes.map(c => ({ ...c, students: roster.filter(s => s.classId === c.id) })))
  } catch (e) {
    logger.error("[prof/classes] GET Error", { error: e })
    return errorResponse("Erreur lors de la récupération des groupes", 500)
  }
}
