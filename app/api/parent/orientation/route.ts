import { type NextRequest } from "next/server"
import { requireParent } from "@/lib/parent-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { filterPostsForParentChild } from "@/lib/orientation/access"
import { formatOrientationPost } from "@/lib/orientation/format"

export async function GET(req: NextRequest) {
  try {
    const parent = await requireParent(req)
    const childIdParam = req.nextUrl.searchParams.get("childId")
    const children = await prisma.student.findMany({
      where: { parentId: parent.parentId },
      select: { id: true, firstName: true, lastName: true, filiere: true, annee: true },
    })
    if (children.length === 0) return successResponse({ children: [], posts: [] })

    const childId = childIdParam ? Number(childIdParam) : children[0].id
    const child = children.find((c) => c.id === childId)
    if (!child) return errorResponse("Enfant introuvable", 404)

    const posts = await prisma.orientationPost.findMany({
      where: { status: "PUBLISHED", visibilityParents: true },
      include: {
        attachments: true,
        understandingStatuses: {
          where: { studentId: child.id },
          select: { status: true, helpType: true, message: true, updatedAt: true },
        },
      },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    })

    const filtered = filterPostsForParentChild(posts, child)
    return successResponse({
      children: children.map((c) => ({
        id: c.id,
        name: `${c.firstName} ${c.lastName}`,
        annee: c.annee,
      })),
      selectedChildId: child.id,
      posts: filtered.map((p) => ({
        ...formatOrientationPost(p),
        childNotUnderstood: p.understandingStatuses[0]?.status !== "UNDERSTOOD" && !!p.understandingStatuses[0],
        childHelpType: p.understandingStatuses[0]?.helpType ?? null,
        childMessage: p.understandingStatuses[0]?.message ?? null,
      })),
    })
  } catch (e) {
    logger.error("[parent/orientation] GET", { error: e })
    return errorResponse("Erreur chargement annonces", 500)
  }
}
