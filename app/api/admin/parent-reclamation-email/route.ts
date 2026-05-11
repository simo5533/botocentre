/**
 * Admin : envoyer une réclamation / message officiel au parent par e-mail (Gmail ou Resend).
 */

import { type NextRequest } from "next/server"
import { z } from "zod"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { sendEmail, emailStatusLabel, getEmailSetupMessage, isEmailConfigured } from "@/lib/send-email"

const bodySchema = z.object({
  studentId: z.number().int().positive().optional(),
  registrationNumber: z.string().trim().min(1).max(120).optional(),
  subject: z.string().min(1).max(300),
  message: z.string().min(1).max(8000),
}).refine((v) => Boolean(v.studentId || v.registrationNumber), {
  message: "studentId ou registrationNumber requis",
  path: ["studentId"],
})

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin()
    if (!isEmailConfigured()) {
      return errorResponse(
        getEmailSetupMessage(),
        503,
        "EMAIL_NOT_CONFIGURED"
      )
    }

    const json = await req.json().catch(() => ({}))
    const parsed = bodySchema.safeParse(json)
    if (!parsed.success) {
      const fields: Record<string, string[]> = {}
      for (const err of parsed.error.errors) {
        const p = err.path.join(".")
        if (!fields[p]) fields[p] = []
        fields[p].push(err.message)
      }
      return errorResponse("Validation échouée", 400, "VALIDATION_ERROR", fields)
    }
    const { studentId, registrationNumber, subject, message } = parsed.data

    const staff = await prisma.admin.findUnique({
      where: { id: admin.adminId },
      select: { email: true, firstName: true, lastName: true, role: true },
    })
    const staffLabel =
      [staff?.firstName, staff?.lastName].filter(Boolean).join(" ").trim() || staff?.email || "Personnel"

    const student = await prisma.student.findFirst({
      where: studentId
        ? { id: studentId }
        : {
            registrationNumber: registrationNumber,
          },
      select: {
        id: true,
        registrationNumber: true,
        firstName: true,
        lastName: true,
        classe: { select: { name: true } },
        parentId: true,
        parent: { select: { id: true, email: true } },
      },
    })
    if (!student) {
      return errorResponse("Élève introuvable", 404, "STUDENT_NOT_FOUND")
    }
    if (!student.parent?.email) {
      return errorResponse("Aucun compte parent lié à cet élève (e-mail parent manquant).", 400, "NO_PARENT_EMAIL")
    }

    const child = `${student.firstName} ${student.lastName}`.trim()
    const classe = student.classe?.name?.trim() || "—"
    const text = [
      `Bonjour,`,
      ``,
      `Vous recevez une communication de l'établissement concernant votre enfant :`,
      `${child} (classe / groupe : ${classe})`,
      ``,
      `Objet : ${subject.trim()}`,
      ``,
      message.trim(),
      ``,
      `---`,
      `Message envoyé par ${staffLabel} (${staff?.role ?? "admin"}).`,
      `Pour répondre, utilisez « Répondre » dans votre messagerie : votre réponse sera adressée à ${staff?.email ?? admin.email}.`,
    ].join("\n")

    const mail = await sendEmail({
      to: [student.parent.email],
      subject: `[École] ${subject.trim()}`,
      text,
      replyTo: staff?.email ?? admin.email,
    })

    try {
      await prisma.parentNotification.create({
        data: {
          parentId: student.parent.id,
          type: "reclamation_ecole",
          title: subject.trim(),
          message: message.trim().length > 600 ? `${message.trim().slice(0, 597)}…` : message.trim(),
          absenceId: null,
        },
      })
    } catch (e) {
      logger.warn("[admin/parent-reclamation-email] parent notification skipped", { error: e })
    }

    logger.info("[admin/parent-reclamation-email] sent", {
      studentId: student.id,
      registrationNumber: student.registrationNumber,
      parentId: student.parent.id,
      emailOk: mail.ok,
    })

    return successResponse({
      email: emailStatusLabel(mail),
    })
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    if (/authentif|Non authentifié/i.test(msg)) {
      return errorResponse(msg, 401)
    }
    logger.error("[admin/parent-reclamation-email] POST", { error: e })
    return errorResponse("Erreur serveur", 500)
  }
}
