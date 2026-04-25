import { type NextRequest } from "next/server"
import { z } from "zod"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { errorResponse, successResponse } from "@/lib/api-response"

const eventSchema = z.object({
  associationId: z.number().int().positive(),
  nom: z.string().min(2),
  date: z.string().min(8),
  description: z.string().optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()
    const associationId = Number(req.nextUrl.searchParams.get("associationId"))
    if (!associationId) return errorResponse("associationId requis", 400)

    const events = await prisma.associationEvent.findMany({
      where: { associationId },
      include: {
        registrations: {
          include: { parent: { select: { id: true, firstName: true, lastName: true, email: true } } },
        },
      },
      orderBy: { date: "desc" },
    })
    return successResponse({ events })
  } catch (e) {
    return errorResponse(e instanceof Error ? e.message : "Erreur serveur", 500)
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin()
    const body = await req.json().catch(() => null)
    const parsed = eventSchema.safeParse(body)
    if (!parsed.success) return errorResponse("Données invalides", 400)

    const event = await prisma.associationEvent.create({
      data: {
        associationId: parsed.data.associationId,
        nom: parsed.data.nom.trim(),
        date: new Date(parsed.data.date),
        description: parsed.data.description?.trim() || null,
      },
    })

    const members = await prisma.associationMember.findMany({
      where: { associationId: parsed.data.associationId },
      select: { parentId: true },
    })
    if (members.length > 0) {
      await prisma.parentNotification.createMany({
        data: members.map((m) => ({
          parentId: m.parentId,
          type: "association_event",
          title: `Nouvel événement: ${event.nom}`,
          message: "Un nouvel événement de l'association des parents est disponible.",
        })),
      })
    }

    return successResponse({ event }, 201)
  } catch (e) {
    return errorResponse(e instanceof Error ? e.message : "Erreur serveur", 500)
  }
}
