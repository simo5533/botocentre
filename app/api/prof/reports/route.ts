/**
 * Rapport / compte rendu professeur : enregistrement, notification admin, e-mails (école + parent).
 */

import { type NextRequest } from "next/server"
import { z } from "zod"
import { requireProfessor } from "@/lib/prof-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { sendEmail, emailStatusLabel } from "@/lib/send-email"
import { getSchoolRecipientEmails } from "@/lib/school-mail"
import { notifyAllAdmins } from "@/lib/notifications/admin-notifications"

const bodySchema = z.object({
  studentId: z.number().int().positive(),
  classId: z.number().int().positive().optional().nullable(),
  summaryLine: z.string().max(400).optional().nullable(),
  body: z.string().min(1, "Compte rendu requis").max(12000),
})

export async function POST(req: NextRequest) {
  try {
    const prof = await requireProfessor()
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
    let { studentId, classId, summaryLine, body } = parsed.data
    const summary = (summaryLine?.trim() || "Compte rendu pédagogique").slice(0, 400)

    const slots = await prisma.classScheduleSlot.findMany({
      where: { professorId: prof.adminId },
      select: { classId: true },
      distinct: ["classId"],
    })
    const allowedClassIds = new Set(slots.map((s) => s.classId))

    const student = await prisma.student.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        classId: true,
        parentId: true,
        parent: { select: { id: true, email: true } },
      },
    })
    if (!student) {
      return errorResponse("Étudiant introuvable", 404, "STUDENT_NOT_FOUND")
    }

    const inClass = student.classId != null && allowedClassIds.has(student.classId)
    if (!inClass) {
      return errorResponse(
        "Vous ne pouvez envoyer un rapport que pour un élève d'une de vos classes.",
        403,
        "NOT_YOUR_STUDENT"
      )
    }

    if (classId != null && classId !== student.classId) {
      if (!allowedClassIds.has(classId)) {
        return errorResponse("Classe invalide.", 400, "INVALID_CLASS")
      }
    }
    if (classId == null) {
      classId = student.classId
    }

    const report = await prisma.professorStudentReport.create({
      data: {
        professorId: prof.adminId,
        studentId: student.id,
        classId: classId ?? student.classId,
        summaryLine: summary,
        body: body.trim(),
      },
    })

    const profRow = await prisma.admin.findUnique({
      where: { id: prof.adminId },
      select: { firstName: true, lastName: true, email: true },
    })
    const profName =
      [profRow?.firstName, profRow?.lastName].filter(Boolean).join(" ").trim() || profRow?.email || "Professeur"
    const studentLabel = `${student.firstName} ${student.lastName}`.trim()

    const textBlock = [
      `Compte rendu (professeur ${profName})`,
      ``,
      `Élève : ${studentLabel}`,
      `Objet : ${summary}`,
      ``,
      report.body,
    ].join("\n")

    const adminEmails = await getSchoolRecipientEmails()
    let schoolMail: Awaited<ReturnType<typeof sendEmail>> = { ok: false, error: "Aucun destinataire école" }
    if (adminEmails.length > 0) {
      schoolMail = await sendEmail({
        to: adminEmails,
        subject: `[Portail] Rapport prof — ${studentLabel}`,
        text: textBlock,
      })
    }

    let parentMail: Awaited<ReturnType<typeof sendEmail>> = { ok: false, error: "Pas de compte parent lié" }
    if (student.parent?.email) {
      parentMail = await sendEmail({
        to: [student.parent.email],
        subject: `[Portail] Compte rendu — ${studentLabel}`,
        text: [
          `Bonjour,`,
          ``,
          `Vous trouverez ci-dessous un compte rendu concernant ${studentLabel}, transmis par ${profName}.`,
          ``,
          `— ${summary} —`,
          ``,
          report.body,
        ].join("\n"),
      })

      try {
        await prisma.parentNotification.create({
          data: {
            parentId: student.parent.id,
            type: "rapport_prof",
            title: `Compte rendu : ${summary}`,
            message: report.body.length > 500 ? `${report.body.slice(0, 497)}…` : report.body,
            absenceId: null,
          },
        })
      } catch (e) {
        logger.warn("[prof/reports] parent notification skipped", { error: e })
      }
    }

    await notifyAllAdmins({
      type: "rapport_prof",
      title: `Rapport prof — ${studentLabel}`,
      message: summary,
      linkUrl: "/admin/parent-messages",
      entityType: "ProfessorStudentReport",
      entityId: report.id,
      excludeAdminId: prof.adminId,
    })

    logger.info("[prof/reports] created", { id: report.id, professorId: prof.adminId, studentId: student.id })

    return successResponse(
      {
        report: { id: report.id, createdAt: report.createdAt.toISOString() },
        emails: {
          school: emailStatusLabel(schoolMail),
          parent: emailStatusLabel(parentMail),
        },
      },
      201
    )
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    if (/authentif|Accès réservé|professeur/i.test(msg)) {
      return errorResponse(msg, 401)
    }
    logger.error("[prof/reports] POST", { error: e })
    return errorResponse("Erreur serveur", 500)
  }
}
