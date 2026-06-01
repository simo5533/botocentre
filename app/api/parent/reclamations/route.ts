/**
 * Communication parent : enregistrement + e-mail équipe + accusé au parent.
 */

import { type NextRequest } from "next/server"
import { z } from "zod"
import { requireParent } from "@/lib/parent-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { sendEmail, emailStatusLabel } from "@/lib/send-email"
import { getSchoolRecipientEmails } from "@/lib/school-mail"
import { notifyAllAdmins } from "@/lib/notifications/admin-notifications"

const bodySchema = z.object({
  studentId: z.number().int().positive(),
  subject: z.string().min(1, "Objet requis").max(300),
  message: z.string().min(1, "Message requis").max(8000),
})

export async function POST(req: NextRequest) {
  try {
    const parent = await requireParent(req)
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
    const { studentId, subject, message } = parsed.data

    const student = await prisma.student.findFirst({
      where: { id: studentId, parentId: parent.parentId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        parent: { select: { email: true } },
      },
    })
    if (!student) {
      return errorResponse("Élève introuvable ou non lié à votre compte.", 403, "STUDENT_NOT_LINKED")
    }

    const complaint = await prisma.parentComplaint.create({
      data: {
        parentId: parent.parentId,
        studentId: student.id,
        subject: subject.trim(),
        message: message.trim(),
      },
    })

    const studentLabel = `${student.firstName} ${student.lastName}`.trim()
    const adminEmails = await getSchoolRecipientEmails()
    const textSchool = [
      `Nouveau message parent (communication)`,
      ``,
      `Parent : ${parent.email}`,
      `Élève : ${studentLabel} (id ${student.id})`,
      `Objet : ${complaint.subject}`,
      ``,
      complaint.message,
    ].join("\n")

    let schoolMail: Awaited<ReturnType<typeof sendEmail>> = { ok: false, error: "Aucun destinataire école" }
    if (adminEmails.length > 0) {
      schoolMail = await sendEmail({
        to: adminEmails,
        subject: `[Portail] Communication — ${complaint.subject}`,
        text: textSchool,
      })
    }

    const textParent = [
      `Bonjour,`,
      ``,
      `Nous avons bien reçu votre message concernant ${studentLabel}.`,
      `Objet : ${complaint.subject}`,
      ``,
      `Référence interne : #${complaint.id}`,
      ``,
      `L'équipe scolaire en prendra connaissance.`,
    ].join("\n")

    const parentMail = await sendEmail({
      to: [parent.email],
      subject: `[Portail] Accusé de réception — ${complaint.subject}`,
      text: textParent,
    })

    await notifyAllAdmins({
      type: "reclamation",
      title: `Communication parent — ${studentLabel}`,
      message: complaint.subject,
      linkUrl: "/admin/parent-messages",
      entityType: "ParentComplaint",
      entityId: complaint.id,
    })

    logger.info("[parent/reclamations] created", { id: complaint.id, parentId: parent.parentId })

    return successResponse(
      {
        complaint: { id: complaint.id, createdAt: complaint.createdAt.toISOString() },
        emails: {
          school: emailStatusLabel(schoolMail),
          parent: emailStatusLabel(parentMail),
        },
      },
      201
    )
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    if (/authentif|requise|introuvable/i.test(msg)) {
      return errorResponse(msg, 401)
    }
    logger.error("[parent/reclamations] POST", { error: e })
    return errorResponse("Erreur serveur", 500)
  }
}
