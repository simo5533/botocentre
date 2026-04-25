import { prisma } from "@/database/db"

export const ASSOCIATION_ROLES = {
  PRESIDENT: "PRESIDENT",
  SECRETAIRE: "SECRETAIRE",
  TRESORIER: "TRESORIER",
  MEMBRE: "MEMBRE",
} as const

export async function getParentAssociationContext(parentId: number) {
  const membership = await prisma.associationMember.findFirst({
    where: { parentId },
    include: {
      association: {
        select: {
          id: true,
          nomAssociation: true,
          presidentId: true,
        },
      },
    },
    orderBy: { id: "asc" },
  })

  if (!membership) return null

  const isPresident =
    membership.role.toUpperCase() === ASSOCIATION_ROLES.PRESIDENT ||
    membership.association.presidentId === parentId

  return {
    associationId: membership.associationId,
    role: membership.role,
    isPresident,
    association: membership.association,
  }
}
