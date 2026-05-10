/**
 * Admin Calendar Events API
 * GET: List events (with get() for null params)
 * POST: Create event
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { z } from "zod"

const createEventSchema = z.object({
  title: z.string().min(1, "Le titre est requis"),
  date: z.string().min(1, "La date est requise"),
  type: z.enum(["event", "exam", "inscription", "holiday", "semester", "excursion"]),
  category: z.string().min(1, "La catégorie est requise"),
  description: z.string().optional(),
  sortOrder: z.number().int().optional().default(0),
})

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()
    const get = (key: string) => req.nextUrl.searchParams.get(key) ?? undefined
    const typeFilter = get("type")

    const where = typeFilter ? { type: typeFilter } : {}
    const events = await prisma.calendarEvent.findMany({
      where,
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    })
    return successResponse(events)
  } catch (error) {
    logger.error("[admin/calendar/events] GET Error", { error })
    return errorResponse("Erreur lors de la récupération des événements", 500)
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin()
    const body = await req.json()
    const parsed = createEventSchema.safeParse(body)
    if (!parsed.success) {
      const msg = parsed.error.errors.map((e) => e.message).join("; ")
      return errorResponse(msg, 400)
    }
    const d = parsed.data
    const event = await prisma.calendarEvent.create({
      data: {
        title: d.title,
        date: d.date,
        type: d.type,
        category: d.category,
        description: d.description,
        sortOrder: d.sortOrder,
      },
    })
    return successResponse(event, 201)
  } catch (error) {
    logger.error("[admin/calendar/events] POST Error", { error })
    return errorResponse("Erreur lors de la création de l'événement", 500)
  }
}
