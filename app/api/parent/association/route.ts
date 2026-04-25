import { type NextRequest } from "next/server"
import { requireParent } from "@/lib/parent-auth"
import { prisma } from "@/database/db"
import { errorResponse, successResponse } from "@/lib/api-response"
import { getParentAssociationContext } from "@/lib/association-permissions"

export async function GET(req: NextRequest) {
  try {
    const parent = await requireParent(req)
    const context = await getParentAssociationContext(parent.parentId)
    if (!context) return successResponse({ association: null, role: null, isPresident: false })

    const association = await prisma.parentAssociation.findUnique({
      where: { id: context.associationId },
      include: {
        president: { select: { id: true, firstName: true, lastName: true, email: true } },
        members: {
          include: { parent: { select: { id: true, firstName: true, lastName: true, email: true } } },
          orderBy: { dateJoin: "asc" },
        },
        meetings: { orderBy: { date: "desc" } },
        events: {
          include: { registrations: { select: { parentId: true } } },
          orderBy: { date: "desc" },
        },
      },
    })

    return successResponse({
      association,
      role: context.role,
      isPresident: context.isPresident,
      me: { parentId: parent.parentId },
    })
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Erreur serveur"
    if (/authentif|introuvable/i.test(msg)) return errorResponse(msg, 401)
    return errorResponse(msg, 500)
  }
}
