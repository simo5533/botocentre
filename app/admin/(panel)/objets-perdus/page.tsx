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
import { PageHeader, AdminFilterPanel, AdminFilterField } from "@/frontend/components/admin-ui"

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
    <div className="space-y-6">
      <PageHeader
        title={
          <span className="inline-flex items-center gap-2">
            <PackageSearch className="h-7 w-7 text-blue-600" aria-hidden />
            Objets perdus
          </span>
        }
        subtitle="Déclarations des parents, élèves et objets trouvés à l'école."
        actions={
          <Button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="admin-btn-primary h-11 w-full sm:w-auto sm:px-6"
          >
            <Plus className="mr-2 h-4 w-4" />
            Enregistrer un objet trouvé
          </Button>
        }
      />

      {showForm && (
        <Card className="admin-data-card">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="text-lg text-slate-900">Nouvel enregistrement</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            <div className="flex flex-wrap gap-4 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  checked={form.kind === "FOUND"}
                  onChange={() => setForm((f) => ({ ...f, kind: "FOUND" }))}
                />
                Objet trouvé
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  checked={form.kind === "LOST"}
                  onChange={() => setForm((f) => ({ ...f, kind: "LOST" }))}
                />
                Signalement perdu
              </label>
            </div>
            <Input
              placeholder="Titre (ex. Sac bleu)"
              className="admin-filter-input"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            />
            <textarea
              className="admin-filter-input min-h-[80px] w-full resize-y"
              placeholder="Description"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label className="text-xs text-slate-500">Catégorie</Label>
                <select
                  className="admin-filter-input mt-1 w-full"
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
                <Label className="text-xs text-slate-500">Lieu</Label>
                <Input
                  className="admin-filter-input mt-1"
                  value={form.location}
                  onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                />
              </div>
            </div>
            {form.kind === "FOUND" && (
              <div>
                <Label className="text-xs text-slate-500">Date de trouvaille</Label>
                <Input
                  type="date"
                  className="admin-filter-input mt-1 max-w-xs"
                  value={form.foundDate}
                  onChange={(e) => setForm((f) => ({ ...f, foundDate: e.target.value }))}
                />
              </div>
            )}
            <LostFoundPhotoField value={photoDraft} onChange={setPhotoDraft} disabled={saving} />
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button type="button" className="admin-btn-primary sm:flex-1" onClick={createItem} disabled={saving}>
                Enregistrer
              </Button>
              <Button type="button" variant="outline" className="rounded-full" onClick={() => setShowForm(false)}>
                Annuler
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <AdminFilterPanel>
        <div className="grid gap-3 sm:grid-cols-2">
          <AdminFilterField label="Type">
            <select
              className="admin-filter-input w-full"
              value={filterKind}
              onChange={(e) => setFilterKind(e.target.value as "" | "LOST" | "FOUND")}
            >
              <option value="">Tous les types</option>
              <option value="LOST">Signalements perdus</option>
              <option value="FOUND">Objets trouvés</option>
            </select>
          </AdminFilterField>
          <AdminFilterField label="Statut">
            <select
              className="admin-filter-input w-full"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as "" | "OPEN" | "RETURNED" | "ARCHIVED")}
            >
              <option value="">Tous statuts</option>
              <option value="OPEN">En attente</option>
              <option value="RETURNED">Restitués</option>
              <option value="ARCHIVED">Archivés</option>
            </select>
          </AdminFilterField>
        </div>
      </AdminFilterPanel>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      ) : items.length === 0 ? (
        <div className="admin-empty-state">
          <PackageSearch className="mb-2 h-8 w-8 text-slate-300" />
          <p className="text-sm text-slate-500">Aucun élément pour ces filtres.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.id} className="admin-lost-found-row">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 flex-1 gap-3">
                  <LostFoundPhotoThumb imageUrl={item.imageUrl} className="h-20 w-20 shrink-0 rounded-xl" />
                  <div className="min-w-0">
                    <div className="mb-1.5 flex flex-wrap gap-2 text-xs">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-medium ${
                          item.kind === "FOUND"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-blue-100 text-blue-800"
                        }`}
                      >
                        {item.kind === "FOUND" ? "Trouvé" : "Perdu"}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-600">
                        {STATUS_LABEL[item.status] ?? item.status}
                      </span>
                    </div>
                    <p className="font-semibold text-slate-900">{item.title}</p>
                    {item.description && <p className="mt-1 text-sm text-slate-600">{item.description}</p>}
                    {item.student && (
                      <p className="mt-1 text-xs text-slate-500">
                        Élève : {item.student.firstName} {item.student.lastName}
                      </p>
                    )}
                    {item.parent && <p className="text-xs text-slate-500">Parent : {item.parent.email}</p>}
                    <p className="mt-2 text-xs text-slate-400">
                      {new Date(item.createdAt).toLocaleString("fr-FR")}
                    </p>
                  </div>
                </div>
                {item.status === "OPEN" && (
                  <div className="flex shrink-0 flex-col gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="rounded-full border-blue-200 text-blue-700"
                      disabled={saving}
                      onClick={() => updateStatus(item.id, "RETURNED")}
                    >
                      <CheckCircle2 className="mr-1 h-4 w-4" />
                      Restitué
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="rounded-full"
                      disabled={saving}
                      onClick={() => updateStatus(item.id, "ARCHIVED")}
                    >
                      <Archive className="mr-1 h-4 w-4" />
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
