"use client"

import { useState } from "react"
import { Loader2 } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"
import { Textarea } from "@/frontend/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/frontend/components/ui/select"
import { ORIENTATION_CATEGORIES, ORIENTATION_STATUSES } from "@/lib/orientation/constants"
import { NIVEAUX, ANNEE_PAR_NIVEAU, type Niveau } from "@/lib/school-levels"

export interface AdminPostFormValues {
  title: string
  description: string
  category: string
  targetNiveau: string | null
  targetAnnees: string[]
  deadlineAt: string
  status: string
  externalLink: string
  visibilityStudents: boolean
  visibilityParents: boolean
  visibilityTeachers: boolean
  comprehensionQuestion: string
  attachments: { fileName: string; fileUrl: string; mimeType: string | null }[]
}

interface Props {
  initial?: Partial<AdminPostFormValues>
  submitLabel?: string
  onSubmit: (values: AdminPostFormValues) => Promise<void>
  onCancel?: () => void
}

const defaults: AdminPostFormValues = {
  title: "",
  description: "",
  category: "ANNONCE",
  targetNiveau: null,
  targetAnnees: [],
  deadlineAt: "",
  status: "DRAFT",
  externalLink: "",
  visibilityStudents: true,
  visibilityParents: true,
  visibilityTeachers: false,
  comprehensionQuestion: "",
  attachments: [],
}

export function AdminPostForm({ initial, submitLabel = "Enregistrer", onSubmit, onCancel }: Props) {
  const [form, setForm] = useState<AdminPostFormValues>({ ...defaults, ...initial })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const niveau = form.targetNiveau as Niveau | null
  const anneeOptions = niveau ? [...ANNEE_PAR_NIVEAU[niveau]] : []

  const handleFile = (file: File | null) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const fileUrl = String(reader.result ?? "")
      setForm((f) => ({
        ...f,
        attachments: [
          ...f.attachments,
          { fileName: file.name, fileUrl, mimeType: file.type || null },
        ],
      }))
    }
    reader.readAsDataURL(file)
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")
    try {
      await onSubmit(form)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur")
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="title">Titre</Label>
          <Input id="title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="desc">Description</Label>
          <Textarea id="desc" rows={8} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
        </div>
        <div className="space-y-2">
          <Label>Catégorie</Label>
          <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {ORIENTATION_CATEGORIES.map((c) => (
                <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Statut</Label>
          <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {ORIENTATION_STATUSES.map((s) => (
                <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Niveau concerné</Label>
          <Select
            value={form.targetNiveau ?? "__all__"}
            onValueChange={(v) => setForm({ ...form, targetNiveau: v === "__all__" ? null : v, targetAnnees: [] })}
          >
            <SelectTrigger><SelectValue placeholder="Tous niveaux" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">Tous niveaux</SelectItem>
              {NIVEAUX.map((n) => (
                <SelectItem key={n} value={n}>{n}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="deadline">Date limite</Label>
          <Input id="deadline" type="datetime-local" value={form.deadlineAt} onChange={(e) => setForm({ ...form, deadlineAt: e.target.value })} />
        </div>
        {niveau && (
          <div className="space-y-2 md:col-span-2">
            <Label>Années ciblées (optionnel — vide = toutes)</Label>
            <div className="flex flex-wrap gap-2">
              {anneeOptions.map((a) => {
                const checked = form.targetAnnees.includes(a)
                return (
                  <label key={a} className="inline-flex items-center gap-1 text-sm border rounded-md px-2 py-1">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setForm({
                          ...form,
                          targetAnnees: checked
                            ? form.targetAnnees.filter((x) => x !== a)
                            : [...form.targetAnnees, a],
                        })
                      }
                    />
                    {a}
                  </label>
                )
              })}
            </div>
          </div>
        )}
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="link">Lien externe</Label>
          <Input id="link" type="url" value={form.externalLink} onChange={(e) => setForm({ ...form, externalLink: e.target.value })} placeholder="https://…" />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="comp-q">Question de compréhension (bonus)</Label>
          <Input
            id="comp-q"
            value={form.comprehensionQuestion}
            onChange={(e) => setForm({ ...form, comprehensionQuestion: e.target.value })}
            placeholder="Ex : As-tu compris les documents nécessaires ?"
          />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label>Fichier joint (PDF ou image)</Label>
          <Input type="file" accept="application/pdf,image/*" onChange={(e) => handleFile(e.target.files?.[0] ?? null)} />
          {form.attachments.length > 0 && (
            <ul className="text-sm text-slate-600">
              {form.attachments.map((a, i) => (
                <li key={i}>{a.fileName}</li>
              ))}
            </ul>
          )}
        </div>
        <div className="md:col-span-2 flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.visibilityStudents} onChange={(e) => setForm({ ...form, visibilityStudents: e.target.checked })} />
            Visible élèves
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.visibilityParents} onChange={(e) => setForm({ ...form, visibilityParents: e.target.checked })} />
            Visible parents
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.visibilityTeachers} onChange={(e) => setForm({ ...form, visibilityTeachers: e.target.checked })} />
            Visible professeurs
          </label>
        </div>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={loading} className="gap-2">
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          {submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Annuler
          </Button>
        )}
      </div>
    </form>
  )
}

function toPayload(form: AdminPostFormValues) {
  return {
    ...form,
    targetNiveau: form.targetNiveau,
    targetAnnees: form.targetAnnees.length ? form.targetAnnees : null,
    deadlineAt: form.deadlineAt ? new Date(form.deadlineAt).toISOString() : null,
    externalLink: form.externalLink.trim() || null,
    comprehensionQuestion: form.comprehensionQuestion.trim() || null,
  }
}

export { toPayload as adminPostFormToPayload }
