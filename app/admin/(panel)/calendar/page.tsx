/**
 * Admin Calendar Management Page
 * Manage academic calendar events (dates importantes + périodes semestres)
 */

"use client"

import { useState, useEffect, useRef } from "react"
import { Calendar as CalendarIcon, Plus, Edit, Trash2, X, Bus, MapPin, Banknote } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Input } from "@/frontend/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Label } from "@/frontend/components/ui/label"
import { Badge } from "@/frontend/components/ui/badge"
import { Textarea } from "@/frontend/components/ui/textarea"
import { LostFoundPhotoField } from "@/frontend/components/lost-found/LostFoundPhotoField"
import { formatPriceLabel } from "@/lib/calendar/format-event"
import { PageHeader } from "@/frontend/components/admin-ui"

interface CalendarEvent {
  id: number
  title: string
  date: string
  type: string
  category: string
  description: string | null
  imageUrl: string | null
  price: string | null
  location: string | null
  meetingPoint: string | null
  details: string | null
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

const emptyExcursionFields = {
  imageUrl: null as string | null,
  price: "",
  location: "",
  meetingPoint: "",
  details: "",
}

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
    type: "event" as CalendarFormType,
    category: "Rentrée",
    description: "",
    sortOrder: 0,
    ...emptyExcursionFields,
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
      ...emptyExcursionFields,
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
      imageUrl: event.imageUrl,
      price: event.price ?? "",
      location: event.location ?? "",
      meetingPoint: event.meetingPoint ?? "",
      details: event.details ?? "",
    })
    setSubmitError("")
    setDialogOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setSubmitError("")
    try {
      const priceNum =
        form.price.trim() === "" ? null : Number.parseFloat(form.price.replace(",", "."))
      if (form.price.trim() !== "" && (priceNum == null || !Number.isFinite(priceNum) || priceNum < 0)) {
        setSubmitError("Prix invalide")
        return
      }

      const url = editingEvent
        ? `/api/admin/calendar/events/${editingEvent.id}`
        : "/api/admin/calendar/events"
      const method = editingEvent ? "PATCH" : "POST"
      const body = {
        title: form.title,
        date: form.date,
        type: form.type,
        category: form.category,
        description: form.description || null,
        sortOrder: form.sortOrder,
        ...(form.type === "excursion"
          ? {
              imageUrl: form.imageUrl,
              price: priceNum,
              location: form.location.trim() || null,
              meetingPoint: form.meetingPoint.trim() || null,
              details: form.details.trim() || null,
            }
          : {}),
      }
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

  const dialogWidth = form.type === "excursion" ? "36rem" : "28rem"

  return (
    <div className="space-y-6">
      <PageHeader
        title="Calendrier académique"
        subtitle="Gérez les dates importantes, les semestres et les excursions affichées aux étudiants"
        actionCards={[
          {
            title: "Nouvel événement",
            description: "Ajouter une date au calendrier",
            icon: Plus,
            variant: "primary",
            onClick: openCreate,
          },
        ]}
      />

      <Card className="admin-data-card">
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
              Aucun événement. Ajoutez des dates (rentrée, examens, vacances, semestres, excursions).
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
                    {ev.type === "excursion" && (
                      <div className="flex flex-wrap gap-2 mt-1 text-xs text-slate-600">
                        {ev.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-emerald-600" />
                            {ev.location}
                          </span>
                        )}
                        {formatPriceLabel(ev.price) && (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                            <Banknote className="w-3 h-3" />
                            {formatPriceLabel(ev.price)}
                          </span>
                        )}
                        {ev.imageUrl && <span className="text-slate-500">· avec photo</span>}
                      </div>
                    )}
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
        className="calendar-dialog max-h-[85vh] overflow-y-auto rounded-lg border border-slate-200 bg-white p-6 shadow-xl"
        style={{ width: `min(${dialogWidth}, calc(100vw - 2rem))` }}
      >
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">{editingEvent ? "Modifier l'événement" : "Nouvel événement"}</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Titre et date tels qu&apos;affichés aux étudiants (ex. « 15 septembre 2024 »).
            </p>
          </div>
          <Button type="button" variant="ghost" size="icon" className="shrink-0" onClick={() => setDialogOpen(false)} aria-label="Fermer">
            <X className="w-4 h-4" />
          </Button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          {submitError && <p className="text-sm text-red-600">{submitError}</p>}
          <div>
            <Label>Titre</Label>
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="ex. Sortie au musée"
              required
            />
          </div>
          <div>
            <Label>Date (affichée)</Label>
            <Input
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              placeholder="ex. 15 mars 2026"
              required
            />
          </div>
          <div>
            <Label>Type</Label>
            <select
              value={form.type}
              onChange={(e) => {
                const type = e.target.value as CalendarFormType
                setForm({
                  ...form,
                  type,
                  category: type === "excursion" ? "Excursions" : form.category,
                })
              }}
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
            <Label>
              {form.type === "excursion"
                ? "Résumé court (affiché sur la carte)"
                : "Description (optionnel)"}
            </Label>
            <Input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder={
                form.type === "excursion"
                  ? "ex. Autorisation parentale requise"
                  : "ex. Préparez-vous bien..."
              }
            />
          </div>

          {form.type === "excursion" && (
            <div className="space-y-4 rounded-lg border border-emerald-100 bg-emerald-50/50 p-4">
              <p className="text-sm font-medium text-emerald-900 flex items-center gap-2">
                <Bus className="w-4 h-4" />
                Détails de la sortie
              </p>
              <LostFoundPhotoField
                value={form.imageUrl}
                onChange={(imageUrl) => setForm({ ...form, imageUrl })}
                disabled={isSubmitting}
              />
              <div>
                <Label>Prix par élève (MAD)</Label>
                <Input
                  type="text"
                  inputMode="decimal"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="ex. 150"
                />
              </div>
              <div>
                <Label>Lieu / destination</Label>
                <Input
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="ex. Musée des civilisations, Rabat"
                />
              </div>
              <div>
                <Label>Point de rendez-vous</Label>
                <Input
                  value={form.meetingPoint}
                  onChange={(e) => setForm({ ...form, meetingPoint: e.target.value })}
                  placeholder="ex. Devant le portail principal à 8h00"
                />
              </div>
              <div>
                <Label>Informations détaillées</Label>
                <Textarea
                  value={form.details}
                  onChange={(e) => setForm({ ...form, details: e.target.value })}
                  placeholder="Programme, tenue, matériel à prévoir, date limite d'inscription…"
                  rows={4}
                  className="resize-y min-h-[5rem]"
                />
              </div>
            </div>
          )}

          <div>
            <Label>Ordre d&apos;affichage (0 = en premier)</Label>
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
