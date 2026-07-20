/**
 * Admin Rooms API – Salles de l'école
 * GET: Liste des salles
 * POST: Créer une salle (nom)
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { z } from "zod"

const createRoomSchema = z.object({
  name: z.string().min(1, "Le nom de la salle est requis"),
  zone: z.string().optional().nullable(),
  capacity: z.number().int().min(1).max(500).optional().default(30),
})

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()
    const { searchParams } = req.nextUrl
    const zoneFilter = searchParams.get("zone")?.trim() || undefined
    const rooms = await prisma.room.findMany({
      where: zoneFilter ? { zone: zoneFilter } : undefined,
      orderBy: [{ zone: "asc" }, { name: "asc" }],
    })
    return successResponse(rooms)
  } catch (error) {
    logger.error("[admin/rooms] GET Error", { error })
    return errorResponse("Erreur lors de la récupération des salles", 500)
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin()
    const body = await req.json()
    const parsed = createRoomSchema.safeParse(body)
    if (!parsed.success) {
      const msg = parsed.error.errors.map((e) => e.message).join("; ")
      return errorResponse(msg, 400)
    }
    const name = parsed.data.name.trim()
    const zone = parsed.data.zone?.trim() || null
    const existing = await prisma.room.findUnique({
      where: { name_zone: { name, zone } },
    })
    if (existing) {
      return errorResponse(
        zone ? `Une salle "${name}" existe déjà dans la zone "${zone}".` : "Une salle avec ce nom existe déjà.",
        409
      )
    }
    const room = await prisma.room.create({
      data: {
        name,
        zone,
        capacity: parsed.data.capacity ?? 30,
      },
    })
    return successResponse(room, 201)
  } catch (error) {
    logger.error("[admin/rooms] POST Error", { error })
    return errorResponse("Erreur lors de la création de la salle", 500)
  }
}
