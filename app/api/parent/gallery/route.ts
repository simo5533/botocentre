import { type NextRequest } from "next/server"
import { requireParent } from "@/lib/parent-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { albumMatchesClassIds, formatGalleryAlbumListItem } from "@/lib/gallery/format"

export async function GET(req: NextRequest) {
  try {
    const payload = await requireParent(req)
    const parent = await prisma.parent.findUnique({
      where: { id: payload.parentId },
      select: {
        students: {
          select: { id: true, firstName: true, lastName: true, classId: true, classe: { select: { name: true } } },
        },
      },
    })
    if (!parent) return errorResponse("Parent introuvable", 404)

    const classIds = [...new Set(parent.students.map((s) => s.classId).filter((id): id is number => id != null))]

    const albums = await prisma.galleryAlbum.findMany({
      where: {
        status: "PUBLISHED",
        visibilityParents: true,
      },
      include: {
        classes: { include: { classe: { select: { id: true, name: true } } } },
        photos: { orderBy: { sortOrder: "asc" }, take: 1 },
        _count: { select: { photos: true } },
      },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    })

    const visible = albums.filter((a) => albumMatchesClassIds(a, classIds)).map(formatGalleryAlbumListItem)

    return successResponse({
      students: parent.students,
      albums: visible,
    })
  } catch (e) {
    logger.error("[parent/gallery] GET", { error: e })
    return errorResponse("Erreur chargement galerie", 500)
  }
}
