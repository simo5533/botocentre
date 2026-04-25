import { type NextRequest } from "next/server"
import { z } from "zod"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { errorResponse, successResponse } from "@/lib/api-response"

const schema = z.object({
  associationId: z.number().int().positive(),
  title: z.string().min(3),
  message: z.string().min(3),
})

export async function POST(req: NextRequest) {
  try {
    await requireAdmin()
    const body = await req.json().catch(() => null)
    const parsed = schema.safeParse(body)
    if (!parsed.success) return errorResponse("Données invalides", 400)

    const members = await prisma.associationMember.findMany({
      where: { associationId: parsed.data.associationId },
      select: { parentId: true },
    })
    if (members.length === 0) return errorResponse("Aucun membre à notifier", 404)

    await prisma.parentNotification.createMany({
      data: members.map((m) => ({
        parentId: m.parentId,
        type: "association_message",
        title: parsed.data.title.trim(),
        message: parsed.data.message.trim(),
      })),
    })

    return successResponse({ sent: true, recipients: members.length })
  } catch (e) {
    return errorResponse(e instanceof Error ? e.message : "Erreur serveur", 500)
  }
}
