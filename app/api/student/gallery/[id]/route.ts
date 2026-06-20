import { type NextRequest } from "next/server"
import { requireAuth } from "@/lib/auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { formatGalleryAlbum } from "@/lib/gallery/format"

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const payload = await requireAuth()
    const { id } = await params
    const albumId = Number(id)
    if (!Number.isFinite(albumId)) return errorResponse("ID invalide", 400)

    const student = await prisma.student.findUnique({
      where: { id: payload.studentId },
      select: { classId: true },
    })
    if (!student?.classId) return errorResponse("Album introuvable", 404)

    const album = await prisma.galleryAlbum.findFirst({
      where: {
        id: albumId,
        status: "PUBLISHED",
        visibilityStudents: true,
        OR: [
          { targetAllClasses: true },
          { classes: { some: { classId: student.classId } } },
        ],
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
    logger.error("[student/gallery/[id]] GET", { error: e })
    return errorResponse("Erreur chargement album", 500)
  }
}
