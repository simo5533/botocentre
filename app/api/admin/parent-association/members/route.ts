import { type NextRequest } from "next/server"
import { z } from "zod"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { errorResponse, successResponse } from "@/lib/api-response"

const createSchema = z.object({
  parentId: z.number().int().positive(),
  associationId: z.number().int().positive(),
  role: z.string().min(3).max(40).default("MEMBRE"),
})

export async function POST(req: NextRequest) {
  try {
    await requireAdmin()
    const body = await req.json().catch(() => null)
    const parsed = createSchema.safeParse(body)
    if (!parsed.success) return errorResponse("Données invalides", 400)

    const [parent, association] = await Promise.all([
      prisma.parent.findUnique({ where: { id: parsed.data.parentId }, select: { id: true } }),
      prisma.parentAssociation.findUnique({ where: { id: parsed.data.associationId }, select: { id: true } }),
    ])
    if (!parent) return errorResponse("Parent introuvable", 404)
    if (!association) return errorResponse("Association introuvable", 404)

    const member = await prisma.associationMember.create({
      data: {
        parentId: parsed.data.parentId,
        associationId: parsed.data.associationId,
        role: parsed.data.role.toUpperCase(),
      },
    })

    return successResponse({ member }, 201)
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Erreur serveur"
    if (/unique/i.test(msg)) return errorResponse("Ce parent est déjà membre", 409)
    return errorResponse(msg, 500)
  }
}
