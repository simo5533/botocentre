import { type NextRequest } from "next/server"
import { requireParent } from "@/lib/parent-auth"
import { prisma } from "@/database/db"
import { errorResponse, successResponse } from "@/lib/api-response"
import { getParentAssociationContext } from "@/lib/association-permissions"

function parseId(id: string): number | null {
  const n = Number(id)
  return Number.isInteger(n) && n > 0 ? n : null
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const parent = await requireParent(req)
    const context = await getParentAssociationContext(parent.parentId)
    if (!context) return errorResponse("Vous n'êtes membre d'aucune association", 403)

    const { id } = await ctx.params
    const eventId = parseId(id)
    if (!eventId) return errorResponse("ID événement invalide", 400)

    const event = await prisma.associationEvent.findUnique({
      where: { id: eventId },
      select: { id: true, associationId: true },
    })
    if (!event || event.associationId !== context.associationId) {
      return errorResponse("Événement introuvable", 404)
    }

    await prisma.associationEventRegistration.create({
      data: { eventId, parentId: parent.parentId },
    })
    return successResponse({ registered: true })
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Erreur serveur"
    if (/unique/i.test(msg)) return errorResponse("Déjà inscrit à cet événement", 409)
    if (/authentif|introuvable/i.test(msg)) return errorResponse(msg, 401)
    return errorResponse(msg, 500)
  }
}

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const parent = await requireParent(req)
    const { id } = await ctx.params
    const eventId = parseId(id)
    if (!eventId) return errorResponse("ID événement invalide", 400)

    await prisma.associationEventRegistration.deleteMany({
      where: { eventId, parentId: parent.parentId },
    })
    return successResponse({ unregistered: true })
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Erreur serveur"
    if (/authentif|introuvable/i.test(msg)) return errorResponse(msg, 401)
    return errorResponse(msg, 500)
  }
}
