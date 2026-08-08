"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { Images, Loader2, Plus, Trash2, Eye, Archive } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"
import { LostFoundPhotoField } from "@/frontend/components/lost-found/LostFoundPhotoField"
import { PageHeader } from "@/frontend/components/admin-ui"

type ClassRow = { id: number; name: string; filiere?: string | null; annee?: string | null }

type AlbumRow = {
  id: number
  title: string
  description: string | null
  status: string
  targetAllClasses: boolean
  visibilityStudents: boolean
  visibilityParents: boolean
  eventDate: string | null
  publishedAt: string | null
  createdAt: string
  classes: { id: number; name: string }[]
  coverPhotoUrl: string | null
  photoCount: number
}

type PhotoDraft = { id: string; dataUrl: string; caption: string }

const STATUS_LABEL: Record<string, string> = {
  DRAFT: "Brouillon",
  PUBLISHED: "Publié",
  ARCHIVED: "Archivé",
}

export default function AdminGalleryPage() {
  const [albums, setAlbums] = useState<AlbumRow[]>([])
  const [classes, setClasses] = useState<ClassRow[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [filterStatus, setFilterStatus] = useState<"" | "DRAFT" | "PUBLISHED" | "ARCHIVED">("")
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    title: "",
    description: "",
    eventDate: "",
    targetAllClasses: true,
    classIds: [] as number[],
    visibilityStudents: true,
    visibilityParents: true,
    publishNow: true,
  })
  const [photoDrafts, setPhotoDrafts] = useState<PhotoDraft[]>([])

  const load = useCallback(async () => {
    try {
      const params = filterStatus ? `?status=${filterStatus}` : ""
      const res = await fetch(`/api/admin/gallery${params}`, { credentials: "include" })
      const json = await res.json()
      if (json.success) setAlbums(json.data ?? [])
    } finally {
      setLoading(false)
    }
  }, [filterStatus])

  useEffect(() => {
    setLoading(true)
    load()
  }, [load])

  useEffect(() => {
    fetch("/api/admin/classes", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.data?.classes)) {
          setClasses(d.data.classes)
        } else if (d.success && Array.isArray(d.data)) {
          setClasses(d.data)
        }
      })
      .catch(() => {})
  }, [])

  const addPhotoDraft = (dataUrl: string | null) => {
    if (!dataUrl) return
    setPhotoDrafts((prev) => [...prev, { id: `p-${Date.now()}-${prev.length}`, dataUrl, caption: "" }])
  }

  const createAlbum = async () => {
    if (!form.title.trim() || photoDrafts.length === 0) return
    if (!form.targetAllClasses && form.classIds.length === 0) return
    setSaving(true)
    try {
      const res = await fetch("/api/admin/gallery", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title.trim(),
          description: form.description.trim() || undefined,
          eventDate: form.eventDate || undefined,
          targetAllClasses: form.targetAllClasses,
          classIds: form.targetAllClasses ? [] : form.classIds,
          visibilityStudents: form.visibilityStudents,
          visibilityParents: form.visibilityParents,
          status: form.publishNow ? "PUBLISHED" : "DRAFT",
          photos: photoDrafts.map((p) => ({ imageDataUrl: p.dataUrl, caption: p.caption || undefined })),
        }),
      })
      const json = await res.json()
      if (json.success) {
        setShowForm(false)
        setForm({
          title: "",
          description: "",
          eventDate: "",
          targetAllClasses: true,
          classIds: [],
          visibilityStudents: true,
          visibilityParents: true,
          publishNow: true,
        })
        setPhotoDrafts([])
        await load()
      }
    } finally {
      setSaving(false)
    }
  }

  const updateStatus = async (id: number, status: string) => {
    setSaving(true)
    try {
      await fetch(`/api/admin/gallery/${id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      })
      await load()
    } finally {
      setSaving(false)
    }
  }

  const deleteAlbum = async (id: number) => {
    if (!window.confirm("Supprimer cet album et toutes ses photos ?")) return
    setSaving(true)
    try {
      await fetch(`/api/admin/gallery/${id}`, { method: "DELETE", credentials: "include" })
      await load()
    } finally {
      setSaving(false)
    }
  }

  const toggleClass = (classId: number) => {
    setForm((f) => ({
      ...f,
      classIds: f.classIds.includes(classId)
        ? f.classIds.filter((id) => id !== classId)
        : [...f.classIds, classId],
    }))
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Galerie photos"
        subtitle="Publiez des photos de sorties, événements ou activités — visibles par les élèves et parents des classes ciblées."
        actions={
          <Button onClick={() => setShowForm((v) => !v)} className="gap-2">
            <Plus className="h-4 w-4" />
            Nouvel album
          </Button>
        }
      />

      {showForm && (
        <Card className="admin-data-card">
          <CardHeader>
            <CardTitle className="text-base">Créer un album</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Titre *</Label>
                <Input
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Ex. Sortie au musée"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Date de l&apos;événement</Label>
                <Input
                  type="date"
                  value={form.eventDate}
                  onChange={(e) => setForm((f) => ({ ...f, eventDate: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <textarea
                className="admin-filter-input min-h-[80px] w-full resize-y"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Courte description de l'album…"
              />
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-4 space-y-3">
              <p className="text-sm font-medium text-slate-800">Diffusion</p>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.targetAllClasses}
                  onChange={(e) => setForm((f) => ({ ...f, targetAllClasses: e.target.checked }))}
                />
                Toutes les classes
              </label>
              {!form.targetAllClasses && (
                <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
                  {classes.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleClass(c.id)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                        form.classIds.includes(c.id)
                          ? "border-blue-600 bg-blue-600 text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:border-blue-300"
                      }`}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-4 text-sm">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.visibilityStudents}
                    onChange={(e) => setForm((f) => ({ ...f, visibilityStudents: e.target.checked }))}
                  />
                  Visible élèves
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.visibilityParents}
                    onChange={(e) => setForm((f) => ({ ...f, visibilityParents: e.target.checked }))}
                  />
                  Visible parents
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.publishNow}
                    onChange={(e) => setForm((f) => ({ ...f, publishNow: e.target.checked }))}
                  />
                  Publier immédiatement
                </label>
              </div>
            </div>

            <div className="space-y-3">
              <Label>Photos * ({photoDrafts.length})</Label>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {photoDrafts.map((p) => (
                  <div key={p.id} className="rounded-lg border border-slate-200 p-2 space-y-2">
                    <img src={p.dataUrl} alt="" className="h-32 w-full rounded-md object-cover" />
                    <Input
                      placeholder="Légende (optionnel)"
                      value={p.caption}
                      onChange={(e) =>
                        setPhotoDrafts((prev) =>
                          prev.map((x) => (x.id === p.id ? { ...x, caption: e.target.value } : x)),
                        )
                      }
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setPhotoDrafts((prev) => prev.filter((x) => x.id !== p.id))}
                    >
                      Retirer
                    </Button>
                  </div>
                ))}
              </div>
              <LostFoundPhotoField value={null} onChange={addPhotoDraft} disabled={saving} />
            </div>

            <div className="flex gap-2">
              <Button onClick={() => void createAlbum()} disabled={saving || !form.title.trim() || photoDrafts.length === 0}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Enregistrer l&apos;album
              </Button>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                Annuler
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <section
        aria-label="Filtres galerie"
        className="admin-glass-filters"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
          <Label
            htmlFor="gallery-filter-status"
            className="shrink-0 text-xs font-semibold tracking-wide text-slate-600 sm:min-w-[4.75rem]"
          >
            Statut
          </Label>
          <select
            id="gallery-filter-status"
            className="admin-filter-input w-full min-w-0 sm:max-w-xs"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as typeof filterStatus)}
          >
            <option value="">Tous</option>
            <option value="PUBLISHED">Publiés</option>
            <option value="DRAFT">Brouillons</option>
            <option value="ARCHIVED">Archivés</option>
          </select>
        </div>
      </section>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
        </div>
      ) : albums.length === 0 ? (
        <div
          role="status"
          aria-live="polite"
          className="relative overflow-hidden rounded-2xl border border-[rgba(16,42,67,0.10)] bg-gradient-to-br from-white via-[#F7FAFD] to-[#E9F1FF] shadow-[0_10px_28px_rgba(16,42,67,0.07)]"
        >
          <div
            className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#1E63E9]/10 blur-2xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-12 -left-8 h-36 w-36 rounded-full bg-[#E9A72F]/15 blur-2xl"
            aria-hidden="true"
          />

          <div className="relative flex flex-col items-center px-5 py-10 text-center sm:px-8 sm:py-12">
            <div className="relative mb-6 h-[88px] w-[120px]" aria-hidden="true">
              <div className="absolute left-0 top-3 h-16 w-20 -rotate-[-8deg] rounded-xl border border-white/80 bg-white/70 shadow-md" />
              <div className="absolute right-0 top-2 h-16 w-20 rotate-[10deg] rounded-xl border border-white/80 bg-white/80 shadow-md" />
              <div className="absolute left-1/2 top-0 flex h-[72px] w-[88px] -translate-x-1/2 items-center justify-center rounded-2xl border border-[#1E63E9]/15 bg-gradient-to-br from-[#E9F1FF] to-white shadow-[0_12px_24px_rgba(30,99,233,0.18)]">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1E63E9] text-white shadow-sm">
                  <Images className="h-5 w-5" />
                </span>
              </div>
            </div>

            <h3 className="text-lg font-bold tracking-tight text-[#102A43] sm:text-xl">
              {filterStatus
                ? "Aucun album pour ce filtre"
                : "Aucun album pour le moment"}
            </h3>
            <p className="mt-2 max-w-md text-sm leading-6 text-slate-600">
              {filterStatus
                ? "Essayez un autre statut, ou créez un nouvel album pour partager les moments de l’école."
                : "Créez votre premier album pour publier les photos de sorties, événements et activités — visibles par les élèves et parents concernés."}
            </p>

            <div className="mt-6 flex w-full max-w-sm flex-col gap-2 sm:flex-row sm:justify-center">
              <Button
                type="button"
                className="min-h-11 w-full gap-2 bg-[#1E63E9] hover:bg-[#1854C7] sm:w-auto"
                onClick={() => {
                  setShowForm(true)
                  window.scrollTo({ top: 0, behavior: "smooth" })
                }}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Nouvel album
              </Button>
              {filterStatus ? (
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 w-full rounded-xl sm:w-auto"
                  onClick={() => setFilterStatus("")}
                >
                  Voir tous les albums
                </Button>
              ) : null}
            </div>

            <ul className="mt-8 grid w-full max-w-lg gap-2 text-left text-xs text-slate-500 sm:grid-cols-3 sm:gap-3">
              {[
                "Ciblez les classes",
                "Ajoutez des légendes",
                "Publiez en un clic",
              ].map((tip) => (
                <li
                  key={tip}
                  className="rounded-xl border border-slate-200/80 bg-white/70 px-3 py-2.5 text-center font-medium text-slate-600 backdrop-blur-sm"
                >
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {albums.map((album) => (
            <Card key={album.id} className="admin-data-card overflow-hidden">
              {album.coverPhotoUrl ? (
                <img src={album.coverPhotoUrl} alt="" className="h-40 w-full object-cover" />
              ) : (
                <div className="flex h-40 items-center justify-center bg-slate-100">
                  <Images className="h-10 w-10 text-slate-300" />
                </div>
              )}
              <CardContent className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-slate-900">{album.title}</h3>
                    <p className="text-xs text-slate-500">
                      {album.photoCount} photo{album.photoCount !== 1 ? "s" : ""} ·{" "}
                      {STATUS_LABEL[album.status] ?? album.status}
                    </p>
                  </div>
                </div>
                {album.description && (
                  <p className="text-sm text-slate-600 line-clamp-2">{album.description}</p>
                )}
                <p className="text-xs text-slate-500">
                  {album.targetAllClasses
                    ? "Toutes les classes"
                    : album.classes.map((c) => c.name).join(", ") || "Aucune classe"}
                </p>
                <div className="flex flex-wrap gap-1 pt-1">
                  {album.status !== "PUBLISHED" && (
                    <Button size="sm" variant="outline" disabled={saving} onClick={() => void updateStatus(album.id, "PUBLISHED")}>
                      <Eye className="h-3.5 w-3.5 mr-1" />
                      Publier
                    </Button>
                  )}
                  {album.status === "PUBLISHED" && (
                    <Button size="sm" variant="outline" disabled={saving} onClick={() => void updateStatus(album.id, "ARCHIVED")}>
                      <Archive className="h-3.5 w-3.5 mr-1" />
                      Archiver
                    </Button>
                  )}
                  <Button size="sm" variant="destructive" disabled={saving} onClick={() => void deleteAlbum(album.id)}>
                    <Trash2 className="h-3.5 w-3.5 mr-1" />
                    Supprimer
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
