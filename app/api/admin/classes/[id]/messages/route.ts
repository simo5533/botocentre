/**
 * Messages envoyés par l'admin à une classe
 * GET: Liste des messages de la classe
 * POST: Envoyer un message à la classe (admin)
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { notifyStudents, notifyParentsOfStudents } from "@/lib/notifications/student-parent-notifications"
import { notifyAllAdmins } from "@/lib/notifications/admin-notifications"
import { z } from "zod"

const createSchema = z.object({
  text: z.string().min(1, "Le message ne peut pas être vide").max(2000, "Message trop long"),
})

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id: idParam } = await params
    const classId = parseInt(idParam, 10)
    if (isNaN(classId)) return errorResponse("Identifiant de groupe invalide", 400)
    const classe = await prisma.classe.findUnique({ where: { id: classId } })
    if (!classe) return errorResponse("Groupe introuvable", 404)
    const messages = await prisma.classMessage.findMany({
      where: { classId },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        admin: { select: { id: true, firstName: true, lastName: true } },
        sender: { select: { id: true, firstName: true, lastName: true } },
      },
    })
    return successResponse(
      messages.map((m) => ({
        id: m.id,
        text: m.text,
        createdAt: m.createdAt,
        admin: m.admin,
        sender: m.sender,
      }))
    )
  } catch (error) {
    logger.error("[admin/classes/[id]/messages] GET Error", { error })
    return errorResponse("Erreur lors de la récupération des messages", 500)
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin()
    const { id: idParam } = await params
    const classId = parseInt(idParam, 10)
    if (isNaN(classId)) return errorResponse("Identifiant de groupe invalide", 400)
    const classe = await prisma.classe.findUnique({ where: { id: classId } })
    if (!classe) return errorResponse("Groupe introuvable", 404)
    const body = await req.json()
    const parsed = createSchema.safeParse(body)
    if (!parsed.success) {
      const msg = parsed.error.errors.map((e) => e.message).join("; ")
      return errorResponse(msg, 400)
    }
    const message = await prisma.classMessage.create({
      data: {
        classId,
        adminId: admin.adminId,
        text: parsed.data.text.trim(),
      },
      include: {
        admin: { select: { id: true, firstName: true, lastName: true } },
      },
    })

    const studentsInClass = await prisma.student.findMany({
      where: { classId },
      select: { id: true },
    })
    const studentIds = studentsInClass.map((s) => s.id)
    if (studentIds.length > 0) {
      const textPreview = message.text.length > 60 ? message.text.slice(0, 60) + "…" : message.text
      await notifyStudents(studentIds, {
        type: "message",
        title: "Nouveau message pour votre groupe",
        message: textPreview,
        linkUrl: "/dashboard?section=documents",
        entityType: "ClassMessage",
        entityId: message.id,
      }).catch((err) => logger.error("[admin/classes/messages] notifyStudents", { error: err }))
      await notifyParentsOfStudents(studentIds, {
        type: "message",
        title: "Message envoyé au groupe de votre enfant",
        message: `Un nouveau message a été envoyé au groupe ${classe.name}.`,
      }).catch((err) => logger.error("[admin/classes/messages] notifyParents", { error: err }))
    }

    await notifyAllAdmins({
      type: "message",
      title: "Message envoyé à un groupe",
      message: `Un message a été envoyé au groupe ${classe.name}.`,
      linkUrl: "/admin/classes",
      entityType: "ClassMessage",
      entityId: message.id,
      excludeAdminId: admin.adminId,
    }).catch((err) => logger.error("[admin/classes/messages] notifyAllAdmins", { error: err }))

    return successResponse(
      {
        id: message.id,
        text: message.text,
        createdAt: message.createdAt,
        admin: message.admin,
      },
      201
    )
  } catch (error) {
    logger.error("[admin/classes/[id]/messages] POST Error", { error })
    return errorResponse("Erreur lors de l'envoi du message", 500)
  }
}
