import { scheduleClassIdsForStudents } from "@/lib/subjects/groups"
import { type NextRequest } from "next/server"
import { requireParent } from "@/lib/parent-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

/** Messages envoyés par l'admin aux classes des enfants du parent */
export async function GET(_req: NextRequest) {
  try {
    const payload = await requireParent(_req)
    const parent = await prisma.parent.findUnique({
      where: { id: payload.parentId },
      select: {
        students: {

          select: { id: true, firstName: true, lastName: true, classId: true, classe: { select: { id: true, name: true } } },
        },
      },
    })
    if (!parent) return errorResponse("Parent introuvable", 404)
    const memberships = await scheduleClassIdsForStudents(parent.students)
    const classIds = [...new Set([...memberships.values()].flat())]
    if (classIds.length === 0) {
      return successResponse({ messagesByClass: {}, students: parent.students })
    }
    const messages = await prisma.classMessage.findMany({
      where: { classId: { in: classIds } },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { admin: { select: { firstName: true, lastName: true } } },
    })
    const messagesByClass: Record<number, Array<{ id: number; text: string; createdAt: Date; senderLabel: string }>> = {}
    for (const m of messages) {
      if (!messagesByClass[m.classId]) messagesByClass[m.classId] = []
      const senderLabel = m.admin
        ? `${m.admin.firstName ?? ""} ${m.admin.lastName ?? ""}`.trim() || "Administration"
        : "Administration"
      messagesByClass[m.classId].push({
        id: m.id,
        text: m.text,
        createdAt: m.createdAt,
        senderLabel,
      })
    }
    return successResponse({
      students: parent.students.map(s => ({ ...s, classIds: memberships.get(s.id) ?? [] })),
      messagesByClass,
    })
  } catch (e) {
    logger.error("[parent/class-messages] Error", { error: e })
    return errorResponse("Erreur serveur", 500)
  }
}
