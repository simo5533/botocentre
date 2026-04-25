import { type NextRequest } from "next/server"
import { requireParent } from "@/lib/parent-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

/** Emploi du temps des classes des enfants du parent */
export async function GET(_req: NextRequest) {
  try {
    const payload = await requireParent(_req)
    const parent = await prisma.parent.findUnique({
      where: { id: payload.parentId },
      select: {
        students: {
          where: { classId: { not: null } },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            classId: true,
            classe: { select: { id: true, name: true } },
          },
        },
      },
    })
    if (!parent) return errorResponse("Parent introuvable", 404)
    const classIds = [...new Set(parent.students.map((s) => s.classId).filter((id): id is number => id != null))]
    if (classIds.length === 0) {
      return successResponse({ students: parent.students, slotsByClass: {} })
    }
    const slots = await prisma.classScheduleSlot.findMany({
      where: { classId: { in: classIds } },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    })
    const slotsByClass: Record<number, typeof slots> = {}
    for (const s of slots) {
      if (!slotsByClass[s.classId]) slotsByClass[s.classId] = []
      slotsByClass[s.classId].push(s)
    }
    return successResponse({
      students: parent.students,
      slotsByClass,
    })
  } catch (e) {
    logger.error("[parent/schedule] Error", { error: e })
    return errorResponse("Erreur serveur", 500)
  }
}
