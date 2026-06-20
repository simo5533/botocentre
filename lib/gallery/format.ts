import { parseOptionalLostFoundImage } from "@/lib/lost-found/parse-image"

type AlbumTargeting = {
  targetAllClasses: boolean
  classes: { classId: number }[]
}

export function albumMatchesClassIds(album: AlbumTargeting, classIds: number[]): boolean {
  if (classIds.length === 0) return false
  if (album.targetAllClasses) return true
  const targets = new Set(album.classes.map((c) => c.classId))
  return classIds.some((id) => targets.has(id))
}

export function parseGalleryPhotos(raw: { imageDataUrl: string; caption?: string }[]) {
  const photos: { imageUrl: string; caption: string | null }[] = []
  for (const item of raw) {
    const parsed = parseOptionalLostFoundImage(item.imageDataUrl)
    if ("error" in parsed) {
      return { error: parsed.error } as const
    }
    if (parsed.imageUrl) {
      photos.push({
        imageUrl: parsed.imageUrl,
        caption: item.caption?.trim() || null,
      })
    }
  }
  if (photos.length === 0) {
    return { error: "Aucune photo valide." } as const
  }
  return { photos } as const
}

export const galleryAlbumInclude = {
  admin: { select: { id: true, firstName: true, lastName: true } },
  classes: { include: { classe: { select: { id: true, name: true } } } },
  photos: { orderBy: { sortOrder: "asc" as const } },
  _count: { select: { photos: true } },
} as const

export function formatGalleryAlbum(album: {
  id: number
  title: string
  description: string | null
  status: string
  targetAllClasses: boolean
  visibilityStudents: boolean
  visibilityParents: boolean
  eventDate: Date | null
  publishedAt: Date | null
  createdAt: Date
  updatedAt: Date
  admin: { id: number; firstName: string | null; lastName: string | null } | null
  classes: { classId: number; classe: { id: number; name: string } }[]
  photos: { id: number; caption: string | null; imageUrl: string; sortOrder: number; createdAt: Date }[]
  _count?: { photos: number }
}) {
  return {
    id: album.id,
    title: album.title,
    description: album.description,
    status: album.status,
    targetAllClasses: album.targetAllClasses,
    visibilityStudents: album.visibilityStudents,
    visibilityParents: album.visibilityParents,
    eventDate: album.eventDate?.toISOString() ?? null,
    publishedAt: album.publishedAt?.toISOString() ?? null,
    createdAt: album.createdAt.toISOString(),
    updatedAt: album.updatedAt.toISOString(),
    author:
      album.admin != null
        ? `${album.admin.firstName ?? ""} ${album.admin.lastName ?? ""}`.trim() || "Administration"
        : "Administration",
    classes: album.classes.map((c) => ({ id: c.classe.id, name: c.classe.name })),
    classIds: album.classes.map((c) => c.classId),
    photos: album.photos.map((p) => ({
      id: p.id,
      caption: p.caption,
      imageUrl: p.imageUrl,
      sortOrder: p.sortOrder,
      createdAt: p.createdAt.toISOString(),
    })),
    photoCount: album._count?.photos ?? album.photos.length,
  }
}

export function formatGalleryAlbumListItem(album: {
  id: number
  title: string
  description: string | null
  status: string
  targetAllClasses: boolean
  visibilityStudents: boolean
  visibilityParents: boolean
  eventDate: Date | null
  publishedAt: Date | null
  createdAt: Date
  classes: { classId: number; classe: { id: number; name: string } }[]
  photos: { id: number; imageUrl: string }[]
  _count: { photos: number }
}) {
  return {
    id: album.id,
    title: album.title,
    description: album.description,
    status: album.status,
    targetAllClasses: album.targetAllClasses,
    visibilityStudents: album.visibilityStudents,
    visibilityParents: album.visibilityParents,
    eventDate: album.eventDate?.toISOString() ?? null,
    publishedAt: album.publishedAt?.toISOString() ?? null,
    createdAt: album.createdAt.toISOString(),
    classes: album.classes.map((c) => ({ id: c.classe.id, name: c.classe.name })),
    coverPhotoUrl: album.photos[0]?.imageUrl ?? null,
    photoCount: album._count.photos,
  }
}
