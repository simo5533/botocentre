/**
 * Disponibilités hebdomadaires d'un professeur
 * GET: Liste des créneaux de disponibilité
 * PUT: Remplacer par une nouvelle liste (body: { slots: [{ dayOfWeek, startTime, endTime }] })
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { z } from "zod"

const slotSchema = z.object({
  dayOfWeek: z.number().int().min(0).max(5),
  startTime: z.string().min(1),
  endTime: z.string().min(1),
})
const putSchema = z.object({
  slots: z.array(slotSchema).default([]),
})

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id: idParam } = await params
    const professorId = parseInt(idParam, 10)
    if (isNaN(professorId)) return errorResponse("ID invalide", 400)

    const admin = await prisma.admin.findUnique({
      where: { id: professorId },
      select: { role: true },
    })
    if (!admin) return errorResponse("Membre du personnel introuvable", 404)
    if (admin.role !== "PROFESSEUR") {
      return successResponse([])
    }

    const slots = await prisma.professorDispo.findMany({
      where: { professorId },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    })
    return successResponse(
      slots.map((s) => ({ dayOfWeek: s.dayOfWeek, startTime: s.startTime, endTime: s.endTime }))
    )
  } catch (e) {
    logger.error("[admin/personnel/[id]/dispo] GET Error", { error: e })
    return errorResponse("Erreur lors de la récupération des disponibilités", 500)
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id: idParam } = await params
    const professorId = parseInt(idParam, 10)
    if (isNaN(professorId)) return errorResponse("ID invalide", 400)

    const admin = await prisma.admin.findUnique({
      where: { id: professorId },
      select: { role: true },
    })
    if (!admin) return errorResponse("Membre du personnel introuvable", 404)
    if (admin.role !== "PROFESSEUR") {
      return errorResponse("Les disponibilités ne s'appliquent qu'aux professeurs", 400)
    }

    const body = await req.json()
    const parsed = putSchema.safeParse(body)
    if (!parsed.success) {
      const msg = parsed.error.errors[0]?.message ?? "Données invalides"
      return errorResponse(msg, 400)
    }

    await prisma.professorDispo.deleteMany({ where: { professorId } })
    const slots = parsed.data.slots
      .map((s) => ({
        professorId,
        dayOfWeek: s.dayOfWeek,
        startTime: s.startTime.trim(),
        endTime: s.endTime.trim(),
      }))
      .filter((s) => s.startTime && s.endTime)
    if (slots.length > 0) {
      await prisma.professorDispo.createMany({ data: slots })
    }

    const updated = await prisma.professorDispo.findMany({
      where: { professorId },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    })
    return successResponse(
      updated.map((s) => ({ dayOfWeek: s.dayOfWeek, startTime: s.startTime, endTime: s.endTime }))
    )
  } catch (e) {
    logger.error("[admin/personnel/[id]/dispo] PUT Error", { error: e })
    return errorResponse("Erreur lors de l'enregistrement des disponibilités", 500)
  }
}
