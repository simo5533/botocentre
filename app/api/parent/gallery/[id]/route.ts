import { type NextRequest } from "next/server"
import { requireParent } from "@/lib/parent-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { formatGalleryAlbum } from "@/lib/gallery/format"

type Params = { params: Promise<{ id: string }> }

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const payload = await requireParent(req)
    const { id } = await params
    const albumId = Number(id)
    if (!Number.isFinite(albumId)) return errorResponse("ID invalide", 400)

    const parent = await prisma.parent.findUnique({
      where: { id: payload.parentId },
      select: { students: { select: { classId: true } } },
    })
    if (!parent) return errorResponse("Album introuvable", 404)

    const classIds = [...new Set(parent.students.map((s) => s.classId).filter((id): id is number => id != null))]
    if (classIds.length === 0) return errorResponse("Album introuvable", 404)

    const album = await prisma.galleryAlbum.findFirst({
      where: {
        id: albumId,
        status: "PUBLISHED",
        visibilityParents: true,
        OR: [{ targetAllClasses: true }, { classes: { some: { classId: { in: classIds } } } }],
      },
      include: {
        admin: { select: { id: true, firstName: true, lastName: true } },
        classes: { include: { classe: { select: { id: true, name: true } } } },
        photos: { orderBy: { sortOrder: "asc" } },
      },
    })
    if (!album) return errorResponse("Album introuvable", 404)
    return successResponse(formatGalleryAlbum({ ...album, _count: { photos: album.photos.length } }))
  } catch (e) {
    logger.error("[parent/gallery/[id]] GET", { error: e })
    return errorResponse("Erreur chargement album", 500)
  }
}
