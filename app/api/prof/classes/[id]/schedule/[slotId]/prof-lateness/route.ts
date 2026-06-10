/**
 * Retard professeur entre séances pour un créneau
 * GET: retard du prof pour la date (?date=YYYY-MM-DD)
 * POST: enregistrer ou retirer (body: { date, late, arrivalTime?, reason? })
 */

import { type NextRequest } from "next/server"
import { requireProfessor } from "@/lib/prof-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { notifyStudents } from "@/lib/notifications/student-parent-notifications"
import { z } from "zod"

const dateRegex = /^\d{4}-\d{2}-\d{2}$/
const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/

const postSchema = z.object({
  date: z.string().regex(dateRegex, "Date invalide (YYYY-MM-DD)"),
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

    const entry = await prisma.classProfessorLateness.findFirst({
      where: { classScheduleSlotId: slotId, professorId: payload.adminId, date },
      select: { arrivalTime: true, reason: true },
    })
    return successResponse({ entry: entry ?? null })
  } catch (error) {
    logger.error("[prof/classes/.../prof-lateness] GET Error", { error })
    return errorResponse("Erreur lors de la récupération du retard professeur", 500)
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
      include: { classe: { select: { students: { select: { id: true } } } } },
    })
    if (!slot) return errorResponse("Créneau introuvable ou non assigné à ce professeur", 404)

    const { date, late, arrivalTime, reason } = parsed.data
    const profId = payload.adminId

    if (late) {
      if (!arrivalTime) return errorResponse("Heure d'arrivée requise (HH:MM)", 400)
      await prisma.classProfessorLateness.upsert({
        where: {
          classScheduleSlotId_professorId_date: {
            classScheduleSlotId: slotId,
            professorId: profId,
            date,
          },
        },
        create: {
          classScheduleSlotId: slotId,
          professorId: profId,
          date,
          arrivalTime,
          reason: reason?.trim() || null,
        },
        update: {
          arrivalTime,
          reason: reason?.trim() || null,
        },
      })
      const studentIds = slot.classe.students.map((s) => s.id)
      if (studentIds.length > 0) {
        const motif = reason?.trim() ? ` Motif : ${reason.trim()}.` : ""
        await notifyStudents(studentIds, {
          type: "absence",
          title: "Retard professeur",
          message: `Le professeur de ${slot.subject} est arrivé en retard le ${date} (arrivée ${arrivalTime}, cours prévu ${slot.startTime}).${motif}`,
          linkUrl: "/dashboard?section=absences",
        }).catch((err) => logger.error("[prof-lateness] notifyStudents", { error: err }))
      }
    } else {
      await prisma.classProfessorLateness.deleteMany({
        where: { classScheduleSlotId: slotId, professorId: profId, date },
      })
    }

    const entry = await prisma.classProfessorLateness.findFirst({
      where: { classScheduleSlotId: slotId, professorId: profId, date },
      select: { arrivalTime: true, reason: true },
    })
    return successResponse({ entry: entry ?? null })
  } catch (error) {
    logger.error("[prof/classes/.../prof-lateness] POST Error", { error })
    return errorResponse("Erreur lors de l'enregistrement du retard professeur", 500)
  }
}
