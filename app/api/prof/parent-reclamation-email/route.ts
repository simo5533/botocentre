/**
 * Professeur : envoyer une réclamation / message au parent par e-mail (Gmail ou Resend).
 * L'élève doit être dans une classe où le prof a un créneau.
 */

import { type NextRequest } from "next/server"
import { z } from "zod"
import { requireProfessor } from "@/lib/prof-auth"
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
    const prof = await requireProfessor()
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

    const slots = await prisma.classScheduleSlot.findMany({
      where: { professorId: prof.adminId },
      select: { classId: true },
      distinct: ["classId"],
    })
    const allowedClassIds = new Set(slots.map((s) => s.classId))

    const profRow = await prisma.admin.findUnique({
      where: { id: prof.adminId },
      select: { email: true, firstName: true, lastName: true },
    })
    const staffLabel =
      [profRow?.firstName, profRow?.lastName].filter(Boolean).join(" ").trim() || profRow?.email || "Professeur"

    const student = await prisma.student.findFirst({
      where: studentId
        ? { id: studentId }
        : {
            registrationNumber,
          },
      select: {
        id: true,
        registrationNumber: true,
        firstName: true,
        lastName: true,
        classId: true,
        classe: { select: { name: true } },
        parentId: true,
        parent: { select: { id: true, email: true } },
      },
    })
    if (!student) {
      return errorResponse("Élève introuvable", 404, "STUDENT_NOT_FOUND")
    }
    const inClass = student.classId != null && allowedClassIds.has(student.classId)
    if (!inClass) {
      return errorResponse(
        "Vous ne pouvez contacter que les parents d'élèves de vos classes.",
        403,
        "NOT_YOUR_STUDENT"
      )
    }
    if (!student.parent?.email) {
      return errorResponse("Aucun compte parent lié à cet élève.", 400, "NO_PARENT_EMAIL")
    }

    const child = `${student.firstName} ${student.lastName}`.trim()
    const classe = student.classe?.name?.trim() || "—"
    const text = [
      `Bonjour,`,
      ``,
      `Vous recevez un message de l'établissement (enseignant) concernant votre enfant :`,
      `${child} (classe / groupe : ${classe})`,
      ``,
      `Objet : ${subject.trim()}`,
      ``,
      message.trim(),
      ``,
      `---`,
      `Message envoyé par ${staffLabel} (professeur).`,
      `Pour répondre : ${profRow?.email ?? prof.email}`,
    ].join("\n")

    const mail = await sendEmail({
      to: [student.parent.email],
      subject: `[École / Prof] ${subject.trim()}`,
      text,
      replyTo: profRow?.email ?? prof.email,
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
      logger.warn("[prof/parent-reclamation-email] parent notification skipped", { error: e })
    }

    logger.info("[prof/parent-reclamation-email] sent", {
      studentId: student.id,
      registrationNumber: student.registrationNumber,
      emailOk: mail.ok,
    })

    return successResponse({ email: emailStatusLabel(mail) })
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    if (/authentif|professeur/i.test(msg)) {
      return errorResponse(msg, 401)
    }
    logger.error("[prof/parent-reclamation-email] POST", { error: e })
    return errorResponse("Erreur serveur", 500)
  }
}
