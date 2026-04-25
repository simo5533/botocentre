import { type NextRequest } from "next/server"
import { z } from "zod"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { errorResponse, successResponse } from "@/lib/api-response"

const updateSchema = z.object({
  role: z.string().min(3).max(40),
})

function parseId(id: string): number | null {
  const n = Number(id)
  return Number.isInteger(n) && n > 0 ? n : null
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin()
    const { id } = await ctx.params
    const memberId = parseId(id)
    if (!memberId) return errorResponse("ID invalide", 400)

    const body = await req.json().catch(() => null)
    const parsed = updateSchema.safeParse(body)
    if (!parsed.success) return errorResponse("Données invalides", 400)

    const member = await prisma.associationMember.update({
      where: { id: memberId },
      data: { role: parsed.data.role.toUpperCase() },
    })
    return successResponse({ member })
  } catch (e) {
    return errorResponse(e instanceof Error ? e.message : "Erreur serveur", 500)
  }
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin()
    const { id } = await ctx.params
    const memberId = parseId(id)
    if (!memberId) return errorResponse("ID invalide", 400)

    const current = await prisma.associationMember.findUnique({
      where: { id: memberId },
      include: { association: { select: { presidentId: true } } },
    })
    if (!current) return errorResponse("Membre introuvable", 404)
    if (current.parentId === current.association.presidentId) {
      return errorResponse("Impossible de supprimer le président", 400)
    }

    await prisma.associationMember.delete({ where: { id: memberId } })
    return successResponse({ deleted: true })
  } catch (e) {
    return errorResponse(e instanceof Error ? e.message : "Erreur serveur", 500)
  }
}
