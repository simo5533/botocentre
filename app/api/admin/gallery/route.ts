import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { createGalleryAlbumSchema } from "@/lib/gallery/schemas"
import {
  formatGalleryAlbum,
  formatGalleryAlbumListItem,
  galleryAlbumInclude,
  parseGalleryPhotos,
} from "@/lib/gallery/format"

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()
    const status = req.nextUrl.searchParams.get("status") ?? undefined
    const albums = await prisma.galleryAlbum.findMany({
      where: status ? { status } : undefined,
      include: {
        classes: { include: { classe: { select: { id: true, name: true } } } },
        photos: { orderBy: { sortOrder: "asc" }, take: 1 },
        _count: { select: { photos: true } },
      },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    })
    return successResponse(albums.map(formatGalleryAlbumListItem))
  } catch (e) {
    logger.error("[admin/gallery] GET", { error: e })
    return errorResponse("Erreur chargement galerie", 500)
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin()
    const body = await req.json()
    const parsed = createGalleryAlbumSchema.safeParse(body)
    if (!parsed.success) {
      return errorResponse(parsed.error.errors.map((x) => x.message).join("; "), 400)
    }
    const d = parsed.data
    const photosParsed = parseGalleryPhotos(d.photos as { imageDataUrl: string; caption?: string }[])
    if ("error" in photosParsed) {
      return errorResponse(photosParsed.error, 400)
    }

    const targetAllClasses = d.targetAllClasses ?? true
    const classIds = targetAllClasses ? [] : [...new Set(d.classIds ?? [])]
    if (!targetAllClasses && classIds.length === 0) {
      return errorResponse("Sélectionnez au moins une classe ou cochez « toutes les classes ».", 400)
    }

    const status = d.status ?? "DRAFT"
    const publishedAt = status === "PUBLISHED" ? new Date() : null

    const album = await prisma.galleryAlbum.create({
      data: {
        title: d.title.trim(),
        description: d.description?.trim() || null,
        status,
        targetAllClasses,
        visibilityStudents: d.visibilityStudents ?? true,
        visibilityParents: d.visibilityParents ?? true,
        eventDate: d.eventDate ? new Date(d.eventDate) : null,
        publishedAt,
        adminId: admin.adminId,
        classes: targetAllClasses
          ? undefined
          : { create: classIds.map((classId) => ({ classId })) },
        photos: {
          create: photosParsed.photos.map((p, i) => ({
            imageUrl: p.imageUrl,
            caption: p.caption,
            sortOrder: i,
          })),
        },
      },
      include: galleryAlbumInclude,
    })

    return successResponse(formatGalleryAlbum(album), 201)
  } catch (e) {
    logger.error("[admin/gallery] POST", { error: e })
    return errorResponse("Erreur création album", 500)
  }
}
