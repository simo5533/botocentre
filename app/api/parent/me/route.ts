import { type NextRequest } from "next/server"
import { requireParent } from "@/lib/parent-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

export async function GET(_req: NextRequest) {
  try {
    const payload = await requireParent(_req)
    const parent = await prisma.parent.findUnique({
      where: { id: payload.parentId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        students: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            filiere: true,
            annee: true,
            classId: true,
            classe: { select: { id: true, name: true } },
          },
        },
      },
    })
    if (!parent) return errorResponse("Parent introuvable", 404)
    return successResponse({ parent })
  } catch (e) {
    logger.error("[parent/me] Error", { error: e })
    return errorResponse("Erreur serveur", 500)
  }
}
