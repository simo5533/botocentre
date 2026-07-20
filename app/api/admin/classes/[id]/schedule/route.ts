/**
 * Emploi du temps d'une classe
 * GET: Liste des créneaux
 * POST: Ajouter un créneau
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { z } from "zod"
import {
  classHeadcountForRoom,
  findRoomByDisplayName,
  isRoomLargeEnoughForHeadcount,
  type ScheduleRoom,
} from "@/lib/schedule-room"

const createSlotSchema = z.object({
  dayOfWeek: z.number().int().min(0).max(5), // 0 = Lundi, 5 = Samedi
  startTime: z.string().min(1, "Heure de début requise"),
  endTime: z.string().min(1, "Heure de fin requise"),
  subject: z.string().min(1, "Matière requise"),
  room: z.string().optional(),
  professorId: z.number().int().positive().optional().nullable(),
})

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id: idParam } = await params
    const classId = parseInt(idParam, 10)
    if (isNaN(classId)) return errorResponse("ID classe invalide", 400)

    const exists = await prisma.classe.findUnique({ where: { id: classId } })
    if (!exists) return errorResponse("Classe introuvable", 404)

    const slots = await prisma.classScheduleSlot.findMany({
      where: { classId },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
      include: {
        professor: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    })
    const slotsWithDisplayName = slots.map((s) => ({
      ...s,
      professorDisplayName: s.professor
        ? [s.professor.firstName, s.professor.lastName].filter(Boolean).join(" ").trim() || s.professor.email || "Professeur"
        : "Non assigné",
    }))
    return successResponse(slotsWithDisplayName)
  } catch (error) {
    logger.error("[admin/classes/[id]/schedule] GET Error", { error })
    return errorResponse("Erreur lors de la récupération de l'emploi du temps", 500)
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id: idParam } = await params
    const classId = parseInt(idParam, 10)
    if (isNaN(classId)) return errorResponse("ID classe invalide", 400)

    const exists = await prisma.classe.findUnique({
      where: { id: classId },
      include: { _count: { select: { students: true } } },
    })
    if (!exists) return errorResponse("Classe introuvable", 404)

    const headcount = classHeadcountForRoom(exists._count.students, exists.capacity)

    const body = await req.json()
    const parsed = createSlotSchema.safeParse(body)
    if (!parsed.success) {
      const msg = parsed.error.errors.map((e) => e.message).join("; ")
      return errorResponse(msg, 400)
    }

    const startTime = parsed.data.startTime.trim()
    const endTime = parsed.data.endTime.trim()
    const roomTrim = parsed.data.room?.trim()
    const professorId = parsed.data.professorId ?? null

    if (roomTrim) {
      const roomRows = await prisma.room.findMany({
        select: { name: true, zone: true, capacity: true },
      })
      const scheduleRooms: ScheduleRoom[] = roomRows.map((r) => ({
        name: r.name,
        zone: r.zone,
        capacity: r.capacity,
      }))
      const matchedRoom = findRoomByDisplayName(scheduleRooms, roomTrim)
      if (matchedRoom && !isRoomLargeEnoughForHeadcount(matchedRoom, headcount)) {
        return errorResponse(
          `La salle « ${roomTrim} » (${matchedRoom.capacity} places) est trop petite pour cette classe (${headcount} élève(s)).`,
          400
        )
      }

      const existing = await prisma.classScheduleSlot.findMany({
        where: {
          dayOfWeek: parsed.data.dayOfWeek,
          room: { not: null },
        },
        select: { room: true, startTime: true, endTime: true, classId: true },
      })
      const roomNorm = roomTrim.toLowerCase()
      const conflict = existing.some(
        (s) =>
          s.room &&
          s.room.toLowerCase() === roomNorm &&
          s.startTime < endTime &&
          s.endTime > startTime
      )
      if (conflict) {
        return errorResponse(
          "Cette salle est déjà utilisée à ce créneau par une autre classe.",
          400
        )
      }
    }

    const slot = await prisma.classScheduleSlot.create({
      data: {
        classId,
        dayOfWeek: parsed.data.dayOfWeek,
        startTime,
        endTime,
        subject: parsed.data.subject.trim(),
        room: roomTrim || null,
        professorId,
      },
      include: {
        professor: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    })
    const professorDisplayName = slot.professor
      ? [slot.professor.firstName, slot.professor.lastName].filter(Boolean).join(" ").trim() || slot.professor.email || "Professeur"
      : "Non assigné"
    return successResponse({ ...slot, professorDisplayName }, 201)
  } catch (error) {
    logger.error("[admin/classes/[id]/schedule] POST Error", { error })
    return errorResponse("Erreur lors de l'ajout du créneau", 500)
  }
}
