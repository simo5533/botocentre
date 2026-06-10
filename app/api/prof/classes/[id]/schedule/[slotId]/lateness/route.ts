/**
 * Gestion des retards élèves pour un créneau (prof)
 * GET: liste des retards (?date=YYYY-MM-DD)
 * POST: enregistrer ou retirer un retard (body: { date, studentId, late, arrivalTime?, reason? })
 */

import { type NextRequest } from "next/server"
import { requireProfessor } from "@/lib/prof-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { notifyStudents, notifyParentsOfStudents } from "@/lib/notifications/student-parent-notifications"
import { z } from "zod"

const dateRegex = /^\d{4}-\d{2}-\d{2}$/
const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/

const postSchema = z.object({
  date: z.string().regex(dateRegex, "Date invalide (YYYY-MM-DD)"),
  studentId: z.number().int().positive(),
  late: z.boolean(),
  arrivalTime: z.string().regex(timeRegex, "Heure invalide (HH:MM)").optional(),
  reason: z.string().max(500).optional(),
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

    const entries = await prisma.classStudentLateness.findMany({
      where: { classScheduleSlotId: slotId, date },
      select: { studentId: true, arrivalTime: true, reason: true },
    })
    return successResponse({ entries })
  } catch (error) {
    logger.error("[prof/classes/.../lateness] GET Error", { error })
    return errorResponse("Erreur lors de la récupération des retards", 500)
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
    })
    if (!slot) return errorResponse("Créneau introuvable ou non assigné à ce professeur", 404)

    const { date, studentId, late, arrivalTime, reason } = parsed.data

    if (late) {
      if (!arrivalTime) return errorResponse("Heure d'arrivée requise (HH:MM)", 400)
      await prisma.classStudentLateness.upsert({
        where: {
          classScheduleSlotId_studentId_date: {
            classScheduleSlotId: slotId,
            studentId,
            date,
          },
        },
        create: {
          classScheduleSlotId: slotId,
          studentId,
          date,
          arrivalTime,
          reason: reason?.trim() || null,
        },
        update: {
          arrivalTime,
          reason: reason?.trim() || null,
        },
      })
      const student = await prisma.student.findUnique({
        where: { id: studentId },
        select: { firstName: true, lastName: true },
      })
      const motif = reason?.trim() ? ` Motif : ${reason.trim()}.` : ""
      await notifyStudents([studentId], {
        type: "absence",
        title: "Retard enregistré",
        message: `Retard enregistré le ${date} (${slot.subject}) — arrivée à ${arrivalTime}.${motif}`,
        linkUrl: "/dashboard?section=absences",
      }).catch((err) => logger.error("[lateness] notifyStudents", { error: err }))
      await notifyParentsOfStudents([studentId], {
        type: "absence",
        title: "Retard enregistré",
        message: `${student?.firstName ?? "Votre enfant"} ${student?.lastName ?? ""} — retard le ${date} (${slot.subject}), arrivée ${arrivalTime}.${motif}`,
      }).catch((err) => logger.error("[lateness] notifyParents", { error: err }))
    } else {
      await prisma.classStudentLateness.deleteMany({
        where: { classScheduleSlotId: slotId, studentId, date },
      })
    }

    const entries = await prisma.classStudentLateness.findMany({
      where: { classScheduleSlotId: slotId, date },
      select: { studentId: true, arrivalTime: true, reason: true },
    })
    return successResponse({ entries })
  } catch (error) {
    logger.error("[prof/classes/.../lateness] POST Error", { error })
    return errorResponse("Erreur lors de l'enregistrement du retard", 500)
  }
}
