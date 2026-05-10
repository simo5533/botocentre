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

const updateEventSchema = z.object({
  title: z.string().min(1).optional(),
  date: z.string().min(1).optional(),
  type: z.enum(["event", "exam", "inscription", "holiday", "semester", "excursion"]).optional(),
  category: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  sortOrder: z.number().int().optional(),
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

    const event = await prisma.calendarEvent.update({
      where: { id },
      data: parsed.data,
    })
    return successResponse(event)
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
