import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { updateGalleryAlbumSchema } from "@/lib/gallery/schemas"
import {
  formatGalleryAlbum,
  galleryAlbumInclude,
  parseGalleryPhotos,
} from "@/lib/gallery/format"

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    await requireAdmin()
    const { id } = await params
    const albumId = Number(id)
    if (!Number.isFinite(albumId)) return errorResponse("ID invalide", 400)

    const album = await prisma.galleryAlbum.findUnique({
      where: { id: albumId },
      include: galleryAlbumInclude,
    })
    if (!album) return errorResponse("Album introuvable", 404)
    return successResponse(formatGalleryAlbum(album))
  } catch (e) {
    logger.error("[admin/gallery/[id]] GET", { error: e })
    return errorResponse("Erreur chargement album", 500)
  }
}

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    await requireAdmin()
    const { id } = await params
    const albumId = Number(id)
    if (!Number.isFinite(albumId)) return errorResponse("ID invalide", 400)

    const body = await req.json()
    const parsed = updateGalleryAlbumSchema.safeParse(body)
    if (!parsed.success) {
      return errorResponse(parsed.error.errors.map((x) => x.message).join("; "), 400)
    }
    const d = parsed.data

    const existing = await prisma.galleryAlbum.findUnique({
      where: { id: albumId },
      include: { photos: { select: { id: true, sortOrder: true } } },
    })
    if (!existing) return errorResponse("Album introuvable", 404)

    let addPhotosData: { imageUrl: string; caption: string | null; sortOrder: number }[] | undefined
    if (d.addPhotos?.length) {
      const photosParsed = parseGalleryPhotos(d.addPhotos as { imageDataUrl: string; caption?: string }[])
      if ("error" in photosParsed) return errorResponse(photosParsed.error, 400)
      const maxSort = existing.photos.reduce((m, p) => Math.max(m, p.sortOrder), -1)
      addPhotosData = photosParsed.photos.map((p, i) => ({
        imageUrl: p.imageUrl,
        caption: p.caption,
        sortOrder: maxSort + 1 + i,
      }))
    }

    const targetAllClasses =
      d.targetAllClasses !== undefined ? d.targetAllClasses : existing.targetAllClasses
    const classIds = targetAllClasses ? [] : [...new Set(d.classIds ?? [])]
    if (d.targetAllClasses === false && classIds.length === 0) {
      return errorResponse("Sélectionnez au moins une classe.", 400)
    }

    const nextStatus = d.status ?? existing.status
    const publishedAt =
      nextStatus === "PUBLISHED" && existing.status !== "PUBLISHED"
        ? new Date()
        : nextStatus !== "PUBLISHED"
          ? null
          : existing.publishedAt

    await prisma.$transaction(async (tx) => {
      if (d.targetAllClasses !== undefined || d.classIds !== undefined) {
        await tx.galleryAlbumClass.deleteMany({ where: { albumId } })
        if (!targetAllClasses && classIds.length > 0) {
          await tx.galleryAlbumClass.createMany({
            data: classIds.map((classId) => ({ albumId, classId })),
          })
        }
      }

      await tx.galleryAlbum.update({
        where: { id: albumId },
        data: {
          ...(d.title !== undefined ? { title: d.title.trim() } : {}),
          ...(d.description !== undefined ? { description: d.description?.trim() || null } : {}),
          ...(d.status !== undefined ? { status: d.status } : {}),
          ...(d.targetAllClasses !== undefined ? { targetAllClasses } : {}),
          ...(d.visibilityStudents !== undefined ? { visibilityStudents: d.visibilityStudents } : {}),
          ...(d.visibilityParents !== undefined ? { visibilityParents: d.visibilityParents } : {}),
          ...(d.eventDate !== undefined
            ? { eventDate: d.eventDate ? new Date(d.eventDate) : null }
            : {}),
          publishedAt,
          ...(addPhotosData
            ? {
                photos: {
                  create: addPhotosData,
                },
              }
            : {}),
        },
      })
    })

    const album = await prisma.galleryAlbum.findUnique({
      where: { id: albumId },
      include: galleryAlbumInclude,
    })
    return successResponse(formatGalleryAlbum(album!))
  } catch (e) {
    logger.error("[admin/gallery/[id]] PATCH", { error: e })
    return errorResponse("Erreur mise à jour album", 500)
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    await requireAdmin()
    const { id } = await params
    const albumId = Number(id)
    if (!Number.isFinite(albumId)) return errorResponse("ID invalide", 400)

    await prisma.galleryAlbum.delete({ where: { id: albumId } })
    return successResponse({ deleted: true })
  } catch (e) {
    logger.error("[admin/gallery/[id]] DELETE", { error: e })
    return errorResponse("Erreur suppression album", 500)
  }
}
