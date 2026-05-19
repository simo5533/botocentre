/**
 * Admin Calendar Event by ID
 * PATCH: Update event
 * DELETE: Delete event
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { z } from "zod"
import { formatCalendarEvent } from "@/lib/calendar/format-event"
import { parseExcursionFields } from "@/lib/calendar/excursion-fields"
import type { Prisma } from "@prisma/client"

const updateEventSchema = z.object({
  title: z.string().min(1).optional(),
  date: z.string().min(1).optional(),
  type: z.enum(["event", "exam", "inscription", "holiday", "semester", "excursion"]).optional(),
  category: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  sortOrder: z.number().int().optional(),
  imageUrl: z.unknown().optional(),
  price: z.union([z.number().finite().min(0).max(999_999.99), z.null()]).optional(),
  location: z.string().max(500).nullable().optional(),
  meetingPoint: z.string().max(500).nullable().optional(),
  details: z.string().max(8000).nullable().optional(),
})

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id: idParam } = await params
    const id = parseInt(idParam, 10)
    if (isNaN(id)) return errorResponse("ID invalide", 400)

    const body = await req.json()
    const parsed = updateEventSchema.safeParse(body)
    if (!parsed.success) {
      const msg = parsed.error.errors.map((e) => e.message).join("; ")
      return errorResponse(msg, 400)
    }

    const excursionParsed = parseExcursionFields(body)
    if (excursionParsed.ok === false) return errorResponse(excursionParsed.error, 400)

    const existing = await prisma.calendarEvent.findUnique({ where: { id } })
    if (!existing) return errorResponse("Événement introuvable", 404)

    const d = parsed.data
    const data: Prisma.CalendarEventUpdateInput = {
      ...excursionParsed.data,
    }
    if (d.title !== undefined) data.title = d.title
    if (d.date !== undefined) data.date = d.date
    if (d.type !== undefined) data.type = d.type
    if (d.category !== undefined) data.category = d.category
    if (d.description !== undefined) data.description = d.description?.trim() || null
    if (d.sortOrder !== undefined) data.sortOrder = d.sortOrder

    const nextType = d.type ?? existing.type
    if (nextType !== "excursion") {
      data.imageUrl = null
      data.price = null
      data.location = null
      data.meetingPoint = null
      data.details = null
    }

    const event = await prisma.calendarEvent.update({
      where: { id },
      data,
    })
    return successResponse(formatCalendarEvent(event))
  } catch (error) {
    logger.error("[admin/calendar/events/[id]] PATCH Error", { error })
    return errorResponse("Erreur lors de la mise à jour de l'événement", 500)
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id: idParam } = await params
    const id = parseInt(idParam, 10)
    if (isNaN(id)) return errorResponse("ID invalide", 400)

    await prisma.calendarEvent.delete({ where: { id } })
    return successResponse({ deleted: true })
  } catch (error) {
    logger.error("[admin/calendar/events/[id]] DELETE Error", { error })
    return errorResponse("Erreur lors de la suppression de l'événement", 500)
  }
}
