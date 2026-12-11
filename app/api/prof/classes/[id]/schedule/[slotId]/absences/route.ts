import { rosterStudentIds } from "@/lib/subjects/groups"
/**
 * Gestion des absences pour un créneau donné (prof)
 * GET: Liste des studentIds absents pour ce créneau à la date donnée (?date=YYYY-MM-DD)
 * POST: Marquer ou retirer une absence (body: { date, studentId, absent: boolean })
 * Réservé aux créneaux où le professeur connecté est assigné.
 */

import { type NextRequest } from "next/server"
import { requireProfessor } from "@/lib/prof-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { notifyAllAdmins } from "@/lib/notifications/admin-notifications"
import { notifyStudents, notifyParentsOfStudents } from "@/lib/notifications/student-parent-notifications"
import { z } from "zod"
import { enqueueMassarAbsence, enqueueMassarAbsenceRemoved } from "@/lib/massar/queue"

const dateRegex = /^\d{4}-\d{2}-\d{2}$/
const postSchema = z.object({
  date: z.string().regex(dateRegex, "Date invalide (YYYY-MM-DD)"),
  studentId: z.number().int().positive(),
  absent: z.boolean(),
})

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; slotId: string }> }
) {
  try {
    const payload = await requireProfessor()
    const { id: classIdParam, slotId: slotIdParam } = await params
    const classId = parseInt(classIdParam, 10)
    const slotId = parseInt(slotIdParam, 10)
    if (isNaN(classId) || isNaN(slotId)) return errorResponse("ID invalide", 400)

    const date = req.nextUrl.searchParams.get("date")
    if (!date || !dateRegex.test(date)) return errorResponse("Paramètre date requis (YYYY-MM-DD)", 400)

    const slot = await prisma.classScheduleSlot.findFirst({
      where: { id: slotId, classId, professorId: payload.adminId },
    })
    if (!slot) return errorResponse("Créneau introuvable ou non assigné à ce professeur", 404)

    const absences = await prisma.classAbsence.findMany({
      where: { classScheduleSlotId: slotId, date },
      select: { studentId: true },
    })
    return successResponse({ absentStudentIds: absences.map((a) => a.studentId) })
  } catch (error) {
    logger.error("[prof/classes/.../absences] GET Error", { error })
    return errorResponse("Erreur lors de la récupération des absences", 500)
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; slotId: string }> }
) {
  try {
    const payload = await requireProfessor()
    const { id: classIdParam, slotId: slotIdParam } = await params
    const classId = parseInt(classIdParam, 10)
    const slotId = parseInt(slotIdParam, 10)
    if (isNaN(classId) || isNaN(slotId)) return errorResponse("ID invalide", 400)

    const body = await req.json()
    const parsed = postSchema.safeParse(body)
    if (!parsed.success) {
      const msg = parsed.error.errors.map((e) => e.message).join("; ")
      return errorResponse(msg, 400)
    }

    const slot = await prisma.classScheduleSlot.findFirst({
      where: { id: slotId, classId, professorId: payload.adminId },
      include: { classe: { select: { name: true } } },
    })
    if (!slot) return errorResponse("Créneau introuvable ou non assigné à ce professeur", 404)

    const { date, studentId, absent } = parsed.data

    if (absent && !(await rosterStudentIds(classId)).includes(studentId)) return errorResponse("Cet élève n’est pas inscrit dans ce groupe.", 400)
    if (absent) {
      const absence = await prisma.classAbsence.upsert({
        where: {
          classScheduleSlotId_studentId_date: {
            classScheduleSlotId: slotId,
            studentId,
            date,
          },
        },
        create: { classScheduleSlotId: slotId, studentId, date },
        update: {},
        select: { id: true },
      })
      const student = await prisma.student.findUnique({
        where: { id: studentId },
        select: { parentId: true, firstName: true, lastName: true },
      })
      if (student?.parentId) {
        await prisma.parentNotification.create({
          data: {
            parentId: student.parentId,
            type: "absence",
            title: "Absence enregistrée",
            message: `${student.firstName} ${student.lastName} a été marqué(e) absent(e) le ${date} (${slot.subject}).`,
            absenceId: absence.id,
          },
        }).catch((err) => logger.error("[absences] Notification parent", { error: err }))
      }
      await notifyAllAdmins({
        type: "absence",
        title: "Nouvelle absence enregistrée",
        message: `${student?.firstName ?? "Étudiant"} ${student?.lastName ?? ""} — ${date} (${slot.subject}).`,
        linkUrl: "/admin/absences",
        entityType: "ClassAbsence",
        entityId: absence.id,
        excludeAdminId: payload.adminId,
      })
      await notifyStudents([studentId], {
        type: "absence",
        title: "Absence enregistrée",
        message: `Vous avez été marqué absent le ${date} (${slot.subject}).`,
        linkUrl: "/dashboard?section=absences",
        entityType: "ClassAbsence",
        entityId: absence.id,
      })
      enqueueMassarAbsence(absence.id, "CREATE").catch((err) =>
        logger.error("[massar] absence sync", { error: err })
      )
    } else {
      const existing = await prisma.classAbsence.findFirst({
        where: { classScheduleSlotId: slotId, studentId, date },
        include: {
          student: { select: { codeMassar: true, registrationNumber: true } },
        },
      })
      await prisma.classAbsence.deleteMany({
        where: { classScheduleSlotId: slotId, studentId, date },
      })
      if (existing) {
        const code =
          (existing.student.codeMassar ?? "").trim() ||
          (existing.student.registrationNumber ?? "").trim()
        enqueueMassarAbsenceRemoved({
          absenceId: existing.id,
          studentId,
          date,
          subject: slot.subject,
          className: slot.classe?.name ?? null,
          codeMassar: code,
          justified: existing.justified,
        }).catch((err) => logger.error("[massar] absence delete sync", { error: err }))
      }
      await notifyStudents([studentId], {
        type: "absence",
        title: "Absence annulée",
        message: `Votre absence du ${date} (${slot.subject}) a été annulée.`,
        linkUrl: "/dashboard?section=absences",
        entityType: "ClassAbsence",
        entityId: null,
      }).catch((err) => logger.error("[absences] notifyStudents annulation", { error: err }))
      await notifyParentsOfStudents([studentId], {
        type: "absence",
        title: "Absence annulée",
        message: `L'absence du ${date} (${slot.subject}) a été annulée pour votre enfant.`,
      }).catch((err) => logger.error("[absences] notifyParents annulation", { error: err }))
      await notifyAllAdmins({
        type: "absence",
        title: "Absence annulée",
        message: `Une absence a été retirée — ${date} (${slot.subject}).`,
        linkUrl: "/admin/absences",
        entityType: "ClassAbsence",
        entityId: null,
        excludeAdminId: payload.adminId,
      }).catch((err) => logger.error("[absences] notifyAllAdmins annulation", { error: err }))
    }

    const absences = await prisma.classAbsence.findMany({
      where: { classScheduleSlotId: slotId, date },
      select: { studentId: true },
    })
    return successResponse({ absentStudentIds: absences.map((a) => a.studentId) })
  } catch (error) {
    logger.error("[prof/classes/.../absences] POST Error", { error })
    return errorResponse("Erreur lors de l'enregistrement de l'absence", 500)
  }
}
