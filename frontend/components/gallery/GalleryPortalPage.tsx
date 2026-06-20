"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowLeft, Images, Loader2 } from "lucide-react"
import { PortalPageContent } from "@/frontend/components/portal/PortalPageContent"
import { Card, CardContent } from "@/frontend/components/ui/card"

type AlbumListItem = {
  id: number
  title: string
  description: string | null
  eventDate: string | null
  coverPhotoUrl: string | null
  photoCount: number
}

type AlbumDetail = AlbumListItem & {
  photos: { id: number; caption: string | null; imageUrl: string }[]
}

const cardClass = "admin-data-card border-0 shadow-[0_8px_28px_rgba(37,99,235,0.08)]"

export function GalleryPortalPage({
  listApiPath,
  detailApiPath,
  backHref,
  title,
  subtitle,
}: {
  listApiPath: string
  detailApiPath: (id: number) => string
  backHref: string
  title: string
  subtitle?: string
}) {
  const [loading, setLoading] = useState(true)
  const [albums, setAlbums] = useState<AlbumListItem[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [detail, setDetail] = useState<AlbumDetail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)

  useEffect(() => {
    fetch(listApiPath, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setAlbums(d.data.albums ?? [])
      })
      .finally(() => setLoading(false))
  }, [listApiPath])

  useEffect(() => {
    if (selectedId == null) {
      setDetail(null)
      return
    }
    setDetailLoading(true)
    fetch(detailApiPath(selectedId), { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setDetail(d.data)
      })
      .finally(() => setDetailLoading(false))
  }, [selectedId, detailApiPath])

  if (selectedId != null) {
    return (
      <PortalPageContent title={detail.title}>
        <button
          type="button"
          onClick={() => setSelectedId(null)}
          className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-blue-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour à la galerie
        </button>
        {detailLoading || !detail ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-blue-400" />
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <h1 className="portal-title">{detail.title}</h1>
              {detail.description && <p className="mt-2 text-sm text-slate-600">{detail.description}</p>}
              {detail.eventDate && (
                <p className="mt-1 text-xs text-slate-500">
                  {new Date(detail.eventDate).toLocaleDateString("fr-FR")}
                </p>
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {detail.photos.map((p) => (
                <figure key={p.id} className="overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm">
                  <img src={p.imageUrl} alt={p.caption ?? ""} className="aspect-[4/3] w-full object-cover" />
                  {p.caption && (
                    <figcaption className="px-3 py-2 text-sm text-slate-600">{p.caption}</figcaption>
                  )}
                </figure>
              ))}
            </div>
          </div>
        )}
      </PortalPageContent>
    )
  }

  return (
    <PortalPageContent title={title}>
      <div className="mb-6">
        <Link href={backHref} className="text-sm text-blue-700 hover:underline">
          ← Retour
        </Link>
        <h1 className="portal-title mt-2">{title}</h1>
        {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-blue-400" />
        </div>
      ) : albums.length === 0 ? (
        <Card className={cardClass}>
          <CardContent className="py-12 text-center text-slate-500">
            <Images className="mx-auto mb-3 h-10 w-10 text-slate-300" />
            Aucune photo publiée pour votre classe pour le moment.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {albums.map((album) => (
            <button
              key={album.id}
              type="button"
              onClick={() => setSelectedId(album.id)}
              className="overflow-hidden rounded-2xl border border-slate-100 bg-white text-left shadow-[0_8px_28px_rgba(37,99,235,0.08)] transition hover:shadow-lg"
            >
              {album.coverPhotoUrl ? (
                <img src={album.coverPhotoUrl} alt="" className="h-44 w-full object-cover" />
              ) : (
                <div className="flex h-44 items-center justify-center bg-slate-50">
                  <Images className="h-10 w-10 text-slate-300" />
                </div>
              )}
              <div className="p-4">
                <h2 className="font-semibold text-slate-900">{album.title}</h2>
                <p className="text-xs text-slate-500 mt-1">
                  {album.photoCount} photo{album.photoCount !== 1 ? "s" : ""}
                  {album.eventDate
                    ? ` · ${new Date(album.eventDate).toLocaleDateString("fr-FR")}`
                    : ""}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </PortalPageContent>
  )
}
