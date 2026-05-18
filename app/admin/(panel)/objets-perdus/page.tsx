"use client"

import { useState, useEffect, useCallback } from "react"
import { PackageSearch, Loader2, Plus, Archive, CheckCircle2 } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"
import { LOST_FOUND_CATEGORIES } from "@/lib/lost-found/constants"
import { LostFoundPhotoField } from "@/frontend/components/lost-found/LostFoundPhotoField"
import { LostFoundPhotoThumb } from "@/frontend/components/lost-found/LostFoundPhotoThumb"

interface ItemRow {
  id: number
  kind: string
  status: string
  title: string
  description: string | null
  category: string | null
  location: string | null
  imageUrl: string | null
  createdAt: string
  student: { id: number; firstName: string; lastName: string; email: string } | null
  parent: { id: number; email: string; firstName: string | null; lastName: string | null } | null
}

const STATUS_LABEL: Record<string, string> = {
  OPEN: "En attente",
  RETURNED: "Restitué",
  ARCHIVED: "Archivé",
}

export default function AdminObjetsPerdusPage() {
  const [items, setItems] = useState<ItemRow[]>([])
  const [loading, setLoading] = useState(true)
  const [filterKind, setFilterKind] = useState<"" | "LOST" | "FOUND">("")
  const [filterStatus, setFilterStatus] = useState<"" | "OPEN" | "RETURNED" | "ARCHIVED">("OPEN")
  const [saving, setSaving] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    kind: "FOUND" as "LOST" | "FOUND",
    title: "",
    description: "",
    category: "",
    location: "",
    foundDate: "",
  })
  const [photoDraft, setPhotoDraft] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams()
      if (filterKind) params.set("kind", filterKind)
      if (filterStatus) params.set("status", filterStatus)
      const res = await fetch(`/api/admin/lost-found?${params}`, { credentials: "include" })
      const json = await res.json()
      if (json.success) setItems(json.data.items ?? [])
    } finally {
      setLoading(false)
    }
  }, [filterKind, filterStatus])

  useEffect(() => {
    setLoading(true)
    load()
  }, [load])

  const createItem = async () => {
    if (!form.title.trim()) return
    setSaving(true)
    try {
      const res = await fetch("/api/admin/lost-found", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          ...form,
          title: form.title.trim(),
          ...(photoDraft ? { imageDataUrl: photoDraft } : {}),
        }),
      })
      const json = await res.json()
      if (json.success) {
        setShowForm(false)
        setForm({ kind: "FOUND", title: "", description: "", category: "", location: "", foundDate: "" })
        setPhotoDraft(null)
        await load()
      }
    } finally {
      setSaving(false)
    }
  }

  const updateStatus = async (id: number, status: string) => {
    setSaving(true)
    try {
      await fetch("/api/admin/lost-found", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update", id, status }),
      })
      await load()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <PackageSearch className="h-7 w-7 text-amber-600" />
            Objets perdus
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Déclarations des parents et objets trouvés à l&apos;école.
          </p>
        </div>
        <Button type="button" onClick={() => setShowForm((v) => !v)} className="bg-amber-600 hover:bg-amber-700">
          <Plus className="h-4 w-4 mr-2" />
          Enregistrer un objet trouvé
        </Button>
      </div>

      {showForm && (
        <Card className="border-amber-100">
          <CardHeader>
            <CardTitle className="text-lg">Nouvel enregistrement</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-4 text-sm">
              <label className="flex items-center gap-2">
                <input type="radio" checked={form.kind === "FOUND"} onChange={() => setForm((f) => ({ ...f, kind: "FOUND" }))} />
                Objet trouvé
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" checked={form.kind === "LOST"} onChange={() => setForm((f) => ({ ...f, kind: "LOST" }))} />
                Signalement perdu
              </label>
            </div>
            <Input placeholder="Titre (ex. Sac bleu)" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
            <textarea
              className="w-full min-h-[80px] rounded-md border border-slate-200 px-3 py-2 text-sm"
              placeholder="Description"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label className="text-xs">Catégorie</Label>
                <select
                  className="mt-1 flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                >
                  <option value="">—</option>
                  {LOST_FOUND_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label className="text-xs">Lieu</Label>
                <Input value={form.location} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} />
              </div>
            </div>
            {form.kind === "FOUND" && (
              <div>
                <Label className="text-xs">Date de trouvaille</Label>
                <Input type="date" value={form.foundDate} onChange={(e) => setForm((f) => ({ ...f, foundDate: e.target.value }))} />
              </div>
            )}
            <LostFoundPhotoField value={photoDraft} onChange={setPhotoDraft} disabled={saving} />
            <div className="flex gap-2">
              <Button type="button" onClick={createItem} disabled={saving}>
                Enregistrer
              </Button>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                Annuler
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Filtres</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <select
            className="h-9 rounded-md border border-slate-200 bg-white px-3 text-sm"
            value={filterKind}
            onChange={(e) => setFilterKind(e.target.value as "" | "LOST" | "FOUND")}
          >
            <option value="">Tous les types</option>
            <option value="LOST">Signalements perdus</option>
            <option value="FOUND">Objets trouvés</option>
          </select>
          <select
            className="h-9 rounded-md border border-slate-200 bg-white px-3 text-sm"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as "" | "OPEN" | "RETURNED" | "ARCHIVED")}
          >
            <option value="">Tous statuts</option>
            <option value="OPEN">En attente</option>
            <option value="RETURNED">Restitués</option>
            <option value="ARCHIVED">Archivés</option>
          </select>
        </CardContent>
      </Card>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-amber-600" />
        </div>
      ) : items.length === 0 ? (
        <p className="text-sm text-slate-500 text-center py-8">Aucun élément pour ces filtres.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex gap-3 min-w-0 flex-1">
                  <LostFoundPhotoThumb imageUrl={item.imageUrl} className="h-20 w-20 shrink-0" />
                  <div className="min-w-0">
                  <div className="flex flex-wrap gap-2 text-xs mb-1">
                    <span className={`rounded px-2 py-0.5 ${item.kind === "FOUND" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"}`}>
                      {item.kind === "FOUND" ? "Trouvé" : "Perdu"}
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5">{STATUS_LABEL[item.status] ?? item.status}</span>
                  </div>
                  <p className="font-semibold">{item.title}</p>
                  {item.description && <p className="text-sm text-slate-600 mt-1">{item.description}</p>}
                  {item.student && (
                    <p className="text-xs text-slate-500 mt-1">
                      Élève : {item.student.firstName} {item.student.lastName}
                      {item.parent ? " (signalement parent ou élève)" : " (signalement élève)"}
                    </p>
                  )}
                  {item.parent && <p className="text-xs text-slate-500">Parent : {item.parent.email}</p>}
                  <p className="text-xs text-slate-400 mt-2">{new Date(item.createdAt).toLocaleString("fr-FR")}</p>
                  </div>
                </div>
                {item.status === "OPEN" && (
                  <div className="flex flex-col gap-1 shrink-0">
                    <Button type="button" size="sm" variant="outline" disabled={saving} onClick={() => updateStatus(item.id, "RETURNED")}>
                      <CheckCircle2 className="h-4 w-4 mr-1" />
                      Restitué
                    </Button>
                    <Button type="button" size="sm" variant="ghost" disabled={saving} onClick={() => updateStatus(item.id, "ARCHIVED")}>
                      <Archive className="h-4 w-4 mr-1" />
                      Archiver
                    </Button>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
