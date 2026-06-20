import { type NextRequest } from "next/server"
import { requireAuth } from "@/lib/auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { albumMatchesClassIds, formatGalleryAlbumListItem } from "@/lib/gallery/format"

export async function GET(_req: NextRequest) {
  try {
    const payload = await requireAuth()
    const student = await prisma.student.findUnique({
      where: { id: payload.studentId },
      select: { classId: true, classe: { select: { name: true } } },
    })
    if (!student) return errorResponse("Étudiant non trouvé", 404)

    const classIds = student.classId != null ? [student.classId] : []
    const albums = await prisma.galleryAlbum.findMany({
      where: {
        status: "PUBLISHED",
        visibilityStudents: true,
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
      className: student.classe?.name ?? null,
      albums: visible,
    })
  } catch (e) {
    logger.error("[student/gallery] GET", { error: e })
    return errorResponse("Erreur chargement galerie", 500)
  }
}
