import { type NextRequest } from "next/server"
import { z } from "zod"
import { requireParent } from "@/lib/parent-auth"
import { prisma } from "@/database/db"
import { errorResponse, successResponse } from "@/lib/api-response"
import { getParentAssociationContext } from "@/lib/association-permissions"

const schema = z.object({
  titre: z.string().min(2),
  date: z.string().min(8),
  description: z.string().optional().nullable(),
})

export async function POST(req: NextRequest) {
  try {
    const parent = await requireParent(req)
    const context = await getParentAssociationContext(parent.parentId)
    if (!context) return errorResponse("Vous n'êtes membre d'aucune association", 403)
    if (!context.isPresident) return errorResponse("Accès réservé au président", 403)

    const body = await req.json().catch(() => null)
    const parsed = schema.safeParse(body)
    if (!parsed.success) return errorResponse("Données invalides", 400)

    const meeting = await prisma.meeting.create({
      data: {
        associationId: context.associationId,
        titre: parsed.data.titre.trim(),
        date: new Date(parsed.data.date),
        description: parsed.data.description?.trim() || null,
      },
    })

    return successResponse({ meeting }, 201)
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Erreur serveur"
    if (/authentif|introuvable/i.test(msg)) return errorResponse(msg, 401)
    return errorResponse(msg, 500)
  }
}
