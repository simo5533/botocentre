/**
 * Rapport / compte rendu professeur : un élève ou toute la classe — notification admin, e-mails (école + parents).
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

const bodySchema = z
  .object({
    wholeClass: z.boolean().optional().default(false),
    studentId: z.number().int().positive().optional(),
    classId: z.number().int().positive().optional().nullable(),
    summaryLine: z.string().max(400).optional().nullable(),
    body: z.string().min(1, "Compte rendu requis").max(12000),
  })
  .superRefine((d, ctx) => {
    if (d.wholeClass) {
      if (d.classId == null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Indiquez la classe pour un envoi à toute la classe.",
          path: ["classId"],
        })
      }
    } else if (d.studentId == null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Indiquez l'élève, ou cochez l'envoi à toute la classe.",
        path: ["studentId"],
      })
    }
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

    const { wholeClass, studentId, summaryLine, body } = parsed.data
    let classId = parsed.data.classId ?? null
    const summary = (summaryLine?.trim() || "Compte rendu pédagogique").slice(0, 400)
    const bodyText = body.trim()

    const slots = await prisma.classScheduleSlot.findMany({
      where: { professorId: prof.adminId },
      select: { classId: true },
      distinct: ["classId"],
    })
    const allowedClassIds = new Set(slots.map((s) => s.classId))

    const profRow = await prisma.admin.findUnique({
      where: { id: prof.adminId },
      select: { firstName: true, lastName: true, email: true },
    })
    const profName =
      [profRow?.firstName, profRow?.lastName].filter(Boolean).join(" ").trim() || profRow?.email || "Professeur"

    if (wholeClass && classId != null) {
      if (!allowedClassIds.has(classId)) {
        return errorResponse("Classe invalide ou non enseignée par vous.", 403, "NOT_YOUR_CLASS")
      }

      const classe = await prisma.classe.findUnique({
        where: { id: classId },
        select: {
          id: true,
          name: true,
          students: {
            where: { parentId: { not: null } },
            select: { parentId: true, parent: { select: { id: true, email: true } } },
          },
        },
      })
      if (!classe) {
        return errorResponse("Classe introuvable", 404, "CLASS_NOT_FOUND")
      }

      const parentMap = new Map<number, { id: number; email: string }>()
      for (const s of classe.students) {
        if (s.parent) parentMap.set(s.parent.id, s.parent)
      }
      const parents = [...parentMap.values()]
      const parentEmails = [...new Set(parents.map((p) => p.email.trim().toLowerCase()).filter(Boolean))]

      const report = await prisma.professorStudentReport.create({
        data: {
          professorId: prof.adminId,
          studentId: null,
          classId: classe.id,
          isClassWide: true,
          summaryLine: summary,
          body: bodyText,
        },
      })

      const classLabel = classe.name
      const textBlock = [
        `Compte rendu pour TOUTE LA CLASSE (professeur ${profName})`,
        ``,
        `Classe : ${classLabel}`,
        `Objet : ${summary}`,
        ``,
        bodyText,
      ].join("\n")

      const adminEmails = await getSchoolRecipientEmails()
      let schoolMail: Awaited<ReturnType<typeof sendEmail>> = { ok: false, error: "Aucun destinataire école" }
      if (adminEmails.length > 0) {
        schoolMail = await sendEmail({
          to: adminEmails,
          subject: `[Portail] Rapport prof — classe ${classLabel}`,
          text: textBlock,
        })
      }

      let parentsMail: Awaited<ReturnType<typeof sendEmail>> = { ok: false, error: "Aucun parent lié dans cette classe" }
      if (parentEmails.length > 0) {
        parentsMail = await sendEmail({
          to: parentEmails,
          subject: `[Portail] Compte rendu — classe ${classLabel}`,
          text: [
            `Bonjour,`,
            ``,
            `Vous trouverez ci-dessous un compte rendu concernant la classe ${classLabel}, transmis par ${profName}.`,
            ``,
            `— ${summary} —`,
            ``,
            bodyText,
          ].join("\n"),
        })
      }

      for (const p of parents) {
        try {
          await prisma.parentNotification.create({
            data: {
              parentId: p.id,
              type: "rapport_prof",
              title: `Compte rendu (classe) : ${summary}`,
              message: bodyText.length > 500 ? `${bodyText.slice(0, 497)}…` : bodyText,
              absenceId: null,
            },
          })
        } catch (e) {
          logger.warn("[prof/reports] parent notification skipped", { parentId: p.id, error: e })
        }
      }

      await notifyAllAdmins({
        type: "rapport_prof",
        title: `Rapport prof — classe ${classLabel}`,
        message: summary,
        linkUrl: "/admin/parent-messages",
        entityType: "ProfessorStudentReport",
        entityId: report.id,
        excludeAdminId: prof.adminId,
      })

      logger.info("[prof/reports] class-wide", { id: report.id, classId: classe.id, parentCount: parents.length })

      return successResponse(
        {
          report: { id: report.id, createdAt: report.createdAt.toISOString(), wholeClass: true },
          emails: {
            school: emailStatusLabel(schoolMail),
            parents: emailStatusLabel(parentsMail),
            parentsNotified: parents.length,
          },
        },
        201
      )
    }

    // --- un élève ---
    const sid = studentId!
    const student = await prisma.student.findUnique({
      where: { id: sid },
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
        isClassWide: false,
        summaryLine: summary,
        body: bodyText,
      },
    })

    const studentLabel = `${student.firstName} ${student.lastName}`.trim()

    const textBlock = [
      `Compte rendu (professeur ${profName})`,
      ``,
      `Élève : ${studentLabel}`,
      `Objet : ${summary}`,
      ``,
      bodyText,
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
          bodyText,
        ].join("\n"),
      })

      try {
        await prisma.parentNotification.create({
          data: {
            parentId: student.parent.id,
            type: "rapport_prof",
            title: `Compte rendu : ${summary}`,
            message: bodyText.length > 500 ? `${bodyText.slice(0, 497)}…` : bodyText,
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

    logger.info("[prof/reports] student", { id: report.id, studentId: student.id })

    return successResponse(
      {
        report: { id: report.id, createdAt: report.createdAt.toISOString(), wholeClass: false },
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
