/**
 * Admin Calendar Management Page
 * Manage academic calendar events (dates importantes + périodes semestres)
 */

"use client"

import { useState, useEffect, useRef } from "react"
import { Calendar as CalendarIcon, Plus, Edit, Trash2, X } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Input } from "@/frontend/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Label } from "@/frontend/components/ui/label"
import { Badge } from "@/frontend/components/ui/badge"

interface CalendarEvent {
  id: number
  title: string
  date: string
  type: string
  category: string
  description: string | null
  sortOrder: number
  createdAt: string
  updatedAt: string
}

const TYPES = [
  { value: "event", label: "Événement" },
  { value: "exam", label: "Examen" },
  { value: "inscription", label: "Inscription" },
  { value: "holiday", label: "Vacances" },
  { value: "semester", label: "Semestre" },
  { value: "excursion", label: "Excursion" },
] as const

const CATEGORIES = ["Rentrée", "Examens", "Inscriptions", "Vacances", "Semestre", "Excursions"]

type CalendarFormType = (typeof TYPES)[number]["value"]

function normalizeCalendarType(raw: string): CalendarFormType {
  const allowed = TYPES.map((t) => t.value) as readonly string[]
  return (allowed.includes(raw) ? raw : "event") as CalendarFormType
}

export default function AdminCalendarPage() {
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [listError, setListError] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null)
  const [form, setForm] = useState({
    title: "",
    date: "",
    type: "event" as (typeof TYPES)[number]["value"],
    category: "Rentrée",
    description: "",
    sortOrder: 0,
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState("")
  const calendarDialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = calendarDialogRef.current
    if (!d) return
    if (dialogOpen) {
      const id = requestAnimationFrame(() => d.showModal())
      return () => cancelAnimationFrame(id)
    }
    d.close()
  }, [dialogOpen])

  const fetchEvents = async () => {
    try {
      const res = await fetch("/api/admin/calendar/events", { credentials: "include" })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setListError(data?.error || "Impossible de charger les événements.")
        setEvents([])
        return
      }
      setListError(null)
      const data = await res.json()
      if (data.success) setEvents(data.data ?? [])
    } catch {
      setListError("Erreur réseau.")
      setEvents([])
    }
  }

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    fetchEvents()
      .then(() => { if (!cancelled) setIsLoading(false) })
      .catch(() => { if (!cancelled) setIsLoading(false) })
    return () => { cancelled = true }
  }, [])

  const openCreate = () => {
    setEditingEvent(null)
    setForm({
      title: "",
      date: "",
      type: "event",
      category: "Rentrée",
      description: "",
      sortOrder: events.length,
    })
    setSubmitError("")
    setDialogOpen(true)
  }

  const openEdit = (event: CalendarEvent) => {
    setEditingEvent(event)
    const cat = CATEGORIES.includes(event.category) ? event.category : "Rentrée"
    setForm({
      title: event.title,
      date: event.date,
      type: normalizeCalendarType(event.type),
      category: cat,
      description: event.description ?? "",
      sortOrder: event.sortOrder,
    })
    setSubmitError("")
    setDialogOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setSubmitError("")
    try {
      const url = editingEvent
        ? `/api/admin/calendar/events/${editingEvent.id}`
        : "/api/admin/calendar/events"
      const method = editingEvent ? "PATCH" : "POST"
      const body = {
        ...form,
        description: form.description || null,
      }
      if (!editingEvent) delete (body as any).id
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) {
        setSubmitError(data?.error || "Erreur")
        return
      }
      setDialogOpen(false)
      fetchEvents()
    } catch {
      setSubmitError("Erreur réseau")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm("Supprimer cet événement ?")) return
    const res = await fetch(`/api/admin/calendar/events/${id}`, {
      method: "DELETE",
      credentials: "include",
    })
    if (res.ok) fetchEvents()
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="portal-title">Calendrier académique</h1>
          <p className="text-sm text-slate-600 mt-1">
            Gérez les dates importantes et les périodes (semestres) affichées aux étudiants
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4 mr-2" />
          Nouvel événement
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarIcon className="w-5 h-5" />
            Événements et dates
          </CardTitle>
        </CardHeader>
        <CardContent>
          {listError && (
            <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-sm">
              {listError}
            </div>
          )}
          {isLoading ? (
            <div className="text-center py-8 text-slate-500">Chargement...</div>
          ) : events.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              Aucun événement. Ajoutez des dates (rentrée, examens, vacances, semestres) pour qu’elles s’affichent sur le calendrier étudiant.
            </div>
          ) : (
            <div className="space-y-2">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-slate-50"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{ev.title}</span>
                      <Badge variant="outline" className="text-xs">
                        {ev.category}
                      </Badge>
                      <span className="text-xs text-slate-500">{ev.type}</span>
                    </div>
                    <p className="text-sm text-slate-600">{ev.date}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(ev)}>
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(ev.id)} className="text-red-600">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <style dangerouslySetInnerHTML={{ __html: ".calendar-dialog::backdrop { background: rgba(0,0,0,0.5); } .calendar-dialog { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); margin: 0; }" }} />
      <dialog
        ref={calendarDialogRef}
        onClose={() => setDialogOpen(false)}
        className="calendar-dialog w-[min(28rem,calc(100vw-2rem))] max-h-[85vh] overflow-y-auto rounded-lg border border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">{editingEvent ? "Modifier l'événement" : "Nouvel événement"}</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Titre et date tels qu’affichés aux étudiants (ex. « 15 septembre 2024 » ou « 20-25 janvier 2025 »).
            </p>
          </div>
          <Button type="button" variant="ghost" size="icon" className="shrink-0" onClick={() => setDialogOpen(false)} aria-label="Fermer">
            <X className="w-4 h-4" />
          </Button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
            {submitError && (
              <p className="text-sm text-red-600">{submitError}</p>
            )}
            <div>
              <Label>Titre</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="ex. Rentrée académique"
                required
              />
            </div>
            <div>
              <Label>Date (affichée)</Label>
              <Input
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                placeholder="ex. 15 septembre 2024 ou 20-25 janvier 2025"
                required
              />
            </div>
            <div>
              <Label>Type</Label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as CalendarFormType })}
                className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-blue-500/20"
              >
                {TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
            <div>
              <Label>Catégorie</Label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-blue-500/20"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <Label>Description (optionnel, conseil aux étudiants)</Label>
              <Input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="ex. Préparez-vous bien..."
              />
            </div>
            <div>
              <Label>Ordre d’affichage (0 = en premier)</Label>
              <Input
                type="number"
                min={0}
                value={form.sortOrder}
                onChange={(e) => setForm({ ...form, sortOrder: parseInt(e.target.value, 10) || 0 })}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Annuler
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Enregistrement..." : "Enregistrer"}
              </Button>
            </div>
          </form>
      </dialog>
    </div>
  )
}
