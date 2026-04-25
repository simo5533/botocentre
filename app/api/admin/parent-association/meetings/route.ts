import { type NextRequest } from "next/server"
import { z } from "zod"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { errorResponse, successResponse } from "@/lib/api-response"

const meetingSchema = z.object({
  associationId: z.number().int().positive(),
  titre: z.string().min(2),
  date: z.string().min(8),
  description: z.string().optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()
    const associationId = Number(req.nextUrl.searchParams.get("associationId"))
    if (!associationId) return errorResponse("associationId requis", 400)

    const meetings = await prisma.meeting.findMany({
      where: { associationId },
      orderBy: { date: "desc" },
    })
    return successResponse({ meetings })
  } catch (e) {
    return errorResponse(e instanceof Error ? e.message : "Erreur serveur", 500)
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin()
    const body = await req.json().catch(() => null)
    const parsed = meetingSchema.safeParse(body)
    if (!parsed.success) return errorResponse("Données invalides", 400)

    const meeting = await prisma.meeting.create({
      data: {
        associationId: parsed.data.associationId,
        titre: parsed.data.titre.trim(),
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
          type: "association_meeting",
          title: `Nouvelle réunion: ${meeting.titre}`,
          message: "Une nouvelle réunion de l'association des parents a été planifiée.",
        })),
      })
    }

    return successResponse({ meeting }, 201)
  } catch (e) {
    return errorResponse(e instanceof Error ? e.message : "Erreur serveur", 500)
  }
}
