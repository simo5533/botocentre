import { scheduleClassIdsForStudent } from "@/lib/subjects/groups"
/**
 * Messages de la classe (étudiant connecté) - lecture seule
 * GET: Liste des messages envoyés par l'admin à la classe de l'étudiant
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
      select: { classId: true },
    })
    if (!student) return errorResponse("Étudiant non trouvé", 404)
    const classIds = await scheduleClassIdsForStudent(payload.studentId, student.classId)
    if (!classIds.length) {
      return successResponse({ messages: [], className: null })
    }
    const messages = await prisma.classMessage.findMany({
      where: { classId: { in: classIds } },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        admin: { select: { id: true, firstName: true, lastName: true } },
        sender: { select: { id: true, firstName: true, lastName: true } },
      },
    })
    const classes = await prisma.classe.findMany({
      where: { id: { in: classIds } },
      select: { name: true },
    })
    return successResponse({
      messages: messages.map((m) => {
        const fromAdmin = m.admin
          ? `${m.admin.firstName ?? ""} ${m.admin.lastName ?? ""}`.trim() || "Administration"
          : null
        const fromStudent = m.sender ? `${m.sender.firstName} ${m.sender.lastName}` : null
        return {
          id: m.id,
          text: m.text,
          createdAt: m.createdAt,
          senderLabel: fromAdmin ?? fromStudent ?? "Administration",
        }
      }),
      className: classes.map(c => c.name).join(" · ") || null,
    })
  } catch (error) {
    logger.error("[student/class-messages] GET Error", { error })
    return errorResponse("Erreur lors de la récupération des messages", 500)
  }
}
