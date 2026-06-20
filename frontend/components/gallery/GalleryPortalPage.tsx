"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { ArrowLeft, Download, Images, Loader2, X } from "lucide-react"
import { PortalPageContent } from "@/frontend/components/portal/PortalPageContent"
import { Card, CardContent } from "@/frontend/components/ui/card"
import { Button } from "@/frontend/components/ui/button"
import { saveGalleryPhoto } from "@/lib/gallery/save-photo"

type AlbumListItem = {
  id: number
  title: string
  description: string | null
  eventDate: string | null
  coverPhotoUrl: string | null
  photoCount: number
}

type GalleryPhoto = { id: number; caption: string | null; imageUrl: string }

type AlbumDetail = AlbumListItem & {
  photos: GalleryPhoto[]
}

const cardClass = "admin-data-card border-0 shadow-[0_8px_28px_rgba(37,99,235,0.08)]"

function photoFilename(albumTitle: string, photo: GalleryPhoto, index: number) {
  const base = photo.caption?.trim() || `${albumTitle}-${index + 1}`
  return `${base}.jpg`
}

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
  const [detailError, setDetailError] = useState<string | null>(null)
  const [lightboxPhoto, setLightboxPhoto] = useState<GalleryPhoto | null>(null)
  const [savingId, setSavingId] = useState<number | null>(null)
  const [saveMsg, setSaveMsg] = useState<string | null>(null)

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
      setDetailError(null)
      setLightboxPhoto(null)
      return
    }
    setDetailLoading(true)
    setDetailError(null)
    fetch(detailApiPath(selectedId), { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setDetail(d.data)
        } else {
          setDetailError(d.error || "Impossible de charger l'album.")
          setDetail(null)
        }
      })
      .catch(() => {
        setDetailError("Erreur réseau.")
        setDetail(null)
      })
      .finally(() => setDetailLoading(false))
  }, [selectedId, detailApiPath])

  const handleSavePhoto = useCallback(
    async (photo: GalleryPhoto, index: number) => {
      if (!detail) return
      setSavingId(photo.id)
      setSaveMsg(null)
      const ok = await saveGalleryPhoto(photo.imageUrl, photoFilename(detail.title, photo, index))
      setSavingId(null)
      setSaveMsg(ok ? "Photo enregistrée (ou ouverte dans un nouvel onglet)." : "Impossible d'enregistrer la photo.")
      window.setTimeout(() => setSaveMsg(null), 4000)
    },
    [detail],
  )

  if (selectedId != null) {
    const pageTitle = detail?.title ?? "Album"

    return (
      <PortalPageContent title={pageTitle} backHref={undefined}>
        <button
          type="button"
          onClick={() => {
            setSelectedId(null)
            setLightboxPhoto(null)
          }}
          className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-blue-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour à la galerie
        </button>

        {detailLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-blue-400" />
          </div>
        ) : detailError ? (
          <p className="rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{detailError}</p>
        ) : detail ? (
          <div className="space-y-4">
            {detail.description && <p className="text-sm text-slate-600">{detail.description}</p>}
            {detail.eventDate && (
              <p className="text-xs text-slate-500">{new Date(detail.eventDate).toLocaleDateString("fr-FR")}</p>
            )}
            {saveMsg && (
              <p className="rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                {saveMsg}
              </p>
            )}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {detail.photos.map((p, index) => (
                <figure
                  key={p.id}
                  className="overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm"
                >
                  <button
                    type="button"
                    className="block w-full text-left"
                    onClick={() => setLightboxPhoto(p)}
                  >
                    <img
                      src={p.imageUrl}
                      alt={p.caption ?? `Photo ${index + 1}`}
                      className="aspect-[4/3] w-full object-cover transition hover:opacity-95"
                    />
                  </button>
                  <figcaption className="flex items-center justify-between gap-2 px-3 py-2">
                    <span className="min-w-0 truncate text-sm text-slate-600">{p.caption || `Photo ${index + 1}`}</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 shrink-0 gap-1 px-2 text-xs"
                      disabled={savingId === p.id}
                      onClick={() => void handleSavePhoto(p, index)}
                    >
                      {savingId === p.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                      Enregistrer
                    </Button>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        ) : null}

        {lightboxPhoto && detail && (
          <div
            className="fixed inset-0 z-[100] flex flex-col bg-black/90 p-4 safe-top safe-bottom"
            role="dialog"
            aria-label="Aperçu photo"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm text-white"
              >
                <X className="h-4 w-4" />
                Fermer
              </button>
              <Button
                type="button"
                size="sm"
                className="gap-1.5"
                disabled={savingId === lightboxPhoto.id}
                onClick={() => {
                  const idx = detail.photos.findIndex((x) => x.id === lightboxPhoto.id)
                  void handleSavePhoto(lightboxPhoto, idx >= 0 ? idx : 0)
                }}
              >
                {savingId === lightboxPhoto.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                Enregistrer la photo
              </Button>
            </div>
            <div className="flex min-h-0 flex-1 items-center justify-center">
              <img
                src={lightboxPhoto.imageUrl}
                alt={lightboxPhoto.caption ?? ""}
                className="max-h-[75vh] max-w-full rounded-lg object-contain"
              />
            </div>
            {lightboxPhoto.caption && (
              <p className="mt-3 text-center text-sm text-white/90">{lightboxPhoto.caption}</p>
            )}
          </div>
        )}
      </PortalPageContent>
    )
  }

  return (
    <PortalPageContent title={title} subtitle={subtitle} backHref={backHref}>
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
                <p className="mt-1 text-xs text-slate-500">
                  {album.photoCount} photo{album.photoCount !== 1 ? "s" : ""}
                  {album.eventDate ? ` · ${new Date(album.eventDate).toLocaleDateString("fr-FR")}` : ""}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </PortalPageContent>
  )
}
