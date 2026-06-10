/**
 * Liste des retards professeur enregistrés par le prof connecté
 */

import { type NextRequest } from "next/server"
import { requireProfessor } from "@/lib/prof-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

export async function GET(_req: NextRequest) {
  try {
    const payload = await requireProfessor()

    const entries = await prisma.classProfessorLateness.findMany({
      where: { professorId: payload.adminId },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 30,
      include: {
        slot: {
          select: {
            subject: true,
            startTime: true,
            endTime: true,
            classe: { select: { name: true } },
          },
        },
      },
    })

    return successResponse({ entries })
  } catch (error) {
    logger.error("[prof/prof-lateness] GET Error", { error })
    return errorResponse("Erreur lors de la récupération des retards", 500)
  }
}
