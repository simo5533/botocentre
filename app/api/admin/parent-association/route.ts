import { type NextRequest } from "next/server"
import { z } from "zod"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { errorResponse, successResponse } from "@/lib/api-response"

const createSchema = z.object({
  nomAssociation: z.string().min(2),
  description: z.string().optional().nullable(),
  presidentId: z.number().int().positive(),
})

export async function GET() {
  try {
    await requireAdmin()
    const [association, parents] = await Promise.all([
      prisma.parentAssociation.findFirst({
      include: {
        president: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
        members: {
          include: {
            parent: {
              select: { id: true, firstName: true, lastName: true, email: true },
            },
          },
          orderBy: { dateJoin: "asc" },
        },
      },
      orderBy: { id: "asc" },
      }),
      prisma.parent.findMany({
        select: { id: true, firstName: true, lastName: true, email: true },
        orderBy: { id: "asc" },
      }),
    ])
    return successResponse({ association, parents })
  } catch (e) {
    return errorResponse(e instanceof Error ? e.message : "Erreur serveur", 500)
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin()
    const body = await req.json().catch(() => null)
    const parsed = createSchema.safeParse(body)
    if (!parsed.success) return errorResponse("Données invalides", 400)

    const existing = await prisma.parentAssociation.findFirst()
    if (existing) {
      return errorResponse("Une association existe déjà. Modifiez-la via l'interface.", 409)
    }

    const president = await prisma.parent.findUnique({
      where: { id: parsed.data.presidentId },
      select: { id: true },
    })
    if (!president) return errorResponse("Président parent introuvable", 404)

    const association = await prisma.parentAssociation.create({
      data: {
        nomAssociation: parsed.data.nomAssociation.trim(),
        description: parsed.data.description?.trim() || null,
        presidentId: parsed.data.presidentId,
        members: {
          create: {
            parentId: parsed.data.presidentId,
            role: "PRESIDENT",
          },
        },
      },
    })

    return successResponse({ association }, 201)
  } catch (e) {
    return errorResponse(e instanceof Error ? e.message : "Erreur serveur", 500)
  }
}
