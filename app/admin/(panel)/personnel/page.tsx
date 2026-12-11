/**
 * Admin Personnel – Gestion du personnel (secrétaires, professeurs)
 */

"use client"

import { useState, useEffect, useRef, useMemo } from "react"
import { UserCog, Plus, Mail, Phone, BookOpen, Building2, X, CalendarDays, ChevronDown, ChevronUp, Clock, Trash2 } from "lucide-react"
import { SCHEDULE_DISPLAY_TIME_OPTIONS, buildScheduleTimeAxis, timeToRowIndex } from "@/lib/schedule-config"
import { Button } from "@/frontend/components/ui/button"
import { Input } from "@/frontend/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Label } from "@/frontend/components/ui/label"
import { Badge } from "@/frontend/components/ui/badge"
import { NIVEAUX, type Niveau } from "@/lib/school-levels"
import { formatProfessorModulesSummary } from "@/lib/professor-modules"
import { PageHeader } from "@/frontend/components/admin-ui/PageHeader"
import { DesktopOnlyTableNotice } from "@/frontend/components/admin-ui/DesktopOnlyTableNotice"

interface PersonnelMember {
  id: number
  email: string
  firstName: string | null
  lastName: string | null
  role: string
  isActive: boolean
  phone: string | null
  department: string | null
  modules: string | null
  modulesDetail?: unknown
  createdAt: string
}

const ROLE_LABELS: Record<string, string> = {
  SCOLARITE: "Secrétaire",
  PROFESSEUR: "Professeur",
  DRIVER: "Chauffeur",
}

const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"] as const
const FORM_TIME_OPTIONS = [...SCHEDULE_DISPLAY_TIME_OPTIONS] as string[]

type ProfessorSlot = {
  id: number
  dayOfWeek: number
  startTime: string
  endTime: string
  subject: string
  room: string | null
  classe: { id: number; name: string; annee: string | null }
}

type DispoSlot = { dayOfWeek: number; startTime: string; endTime: string }

type ModuleFormRow = { moduleName: string; niveaux: Niveau[] }

const defaultModuleRow = (): ModuleFormRow => ({
  moduleName: "",
  niveaux: [...NIVEAUX],
})

export default function AdminPersonnelPage() {
  const [list, setList] = useState<PersonnelMember[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [roleFilter, setRoleFilter] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [formRole, setFormRole] = useState<"SCOLARITE" | "PROFESSEUR" | "DRIVER">("SCOLARITE")
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    phone: "",
    department: "",
  })
  const [moduleRows, setModuleRows] = useState<ModuleFormRow[]>([defaultModuleRow()])
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)
  const dialogRef = useRef<HTMLDialogElement>(null)

  const [expandedProfessorId, setExpandedProfessorId] = useState<number | null>(null)
  const [professorSchedules, setProfessorSchedules] = useState<Record<number, ProfessorSlot[]>>({})
  const [scheduleLoadingId, setScheduleLoadingId] = useState<number | null>(null)
  const [professorDispos, setProfessorDispos] = useState<Record<number, DispoSlot[]>>({})
  const [dispoLoadingId, setDispoLoadingId] = useState<number | null>(null)
  const [dispoSavingId, setDispoSavingId] = useState<number | null>(null)
  const [dispoForm, setDispoForm] = useState<{ dayOfWeek: number; startTime: string; endTime: string }>({
    dayOfWeek: 0,
    startTime: "08:30",
    endTime: "10:30",
  })

  useEffect(() => {
    const d = dialogRef.current
    if (!d) return
    if (dialogOpen) {
      const id = requestAnimationFrame(() => d.showModal())
      return () => cancelAnimationFrame(id)
    }
    d.close()
  }, [dialogOpen])

  const fetchList = async () => {
    setIsLoading(true)
    try {
      const url = roleFilter
        ? `/api/admin/personnel?role=${encodeURIComponent(roleFilter)}`
        : "/api/admin/personnel"
      const res = await fetch(url, { credentials: "include" })
      const data = await res.json()
      if (data.success && Array.isArray(data.data)) {
        setList(data.data)
      } else {
        setList([])
      }
    } catch {
      setList([])
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchList()
  }, [roleFilter])

  const fetchProfessorSchedule = async (professorId: number) => {
    setScheduleLoadingId(professorId)
    try {
      const res = await fetch(`/api/admin/personnel/${professorId}/schedule`, { credentials: "include" })
      const data = await res.json()
      if (data.success && Array.isArray(data.data)) {
        setProfessorSchedules((prev) => ({ ...prev, [professorId]: data.data }))
      } else {
        setProfessorSchedules((prev) => ({ ...prev, [professorId]: [] }))
      }
    } catch {
      setProfessorSchedules((prev) => ({ ...prev, [professorId]: [] }))
    } finally {
      setScheduleLoadingId(null)
    }
  }

  const fetchProfessorDispo = async (professorId: number) => {
    setDispoLoadingId(professorId)
    try {
      const res = await fetch(`/api/admin/personnel/${professorId}/dispo`, { credentials: "include" })
      const data = await res.json()
      if (data.success && Array.isArray(data.data)) {
        setProfessorDispos((prev) => ({ ...prev, [professorId]: data.data }))
      } else {
        setProfessorDispos((prev) => ({ ...prev, [professorId]: [] }))
      }
    } catch {
      setProfessorDispos((prev) => ({ ...prev, [professorId]: [] }))
    } finally {
      setDispoLoadingId(null)
    }
  }

  const saveProfessorDispo = async (professorId: number) => {
    setDispoSavingId(professorId)
    try {
      const slots = professorDispos[professorId] ?? []
      const res = await fetch(`/api/admin/personnel/${professorId}/dispo`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ slots }),
      })
      const data = await res.json()
      if (data.success && Array.isArray(data.data)) {
        setProfessorDispos((prev) => ({ ...prev, [professorId]: data.data }))
      }
    } finally {
      setDispoSavingId(null)
    }
  }

  const addDispoSlot = (professorId: number) => {
    const slots = professorDispos[professorId] ?? []
    setProfessorDispos((prev) => ({
      ...prev,
      [professorId]: [...slots, { ...dispoForm }],
    }))
  }

  const removeDispoSlot = (professorId: number, index: number) => {
    const slots = (professorDispos[professorId] ?? []).filter((_, i) => i !== index)
    setProfessorDispos((prev) => ({ ...prev, [professorId]: slots }))
  }

  const toggleProfessorCalendar = (member: PersonnelMember) => {
    if (member.role !== "PROFESSEUR") return
    const id = member.id
    if (expandedProfessorId === id) {
      setExpandedProfessorId(null)
      return
    }
    setExpandedProfessorId(id)
    if (!professorSchedules[id]) {
      fetchProfessorSchedule(id)
    }
    if (professorDispos[id] === undefined) {
      fetchProfessorDispo(id)
    }
  }

  const handleOpenDialog = () => {
    setForm({
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      phone: "",
      department: "",
    })
    setModuleRows([defaultModuleRow()])
    setFormRole("SCOLARITE")
    setError("")
    setDialogOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    if (!form.firstName.trim() || !form.lastName.trim() || !form.email.trim() || !form.password) {
      setError("Prénom, nom, email et mot de passe sont requis.")
      return
    }
    setSaving(true)
    try {
      const body: Record<string, string> = {
        role: formRole.toUpperCase(),
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        password: form.password,
      }
      if (form.phone.trim()) body.phone = form.phone.trim()
      if (formRole === "PROFESSEUR") {
        if (form.department.trim()) body.department = form.department.trim()
        const detail = moduleRows
          .map((r) => ({
            moduleName: r.moduleName.trim(),
            niveaux: r.niveaux,
          }))
          .filter((r) => r.moduleName.length > 0 && r.niveaux.length > 0)
        if (detail.length > 0) {
          ;(body as Record<string, unknown>).modulesDetail = detail
        }
      }
      const res = await fetch("/api/admin/personnel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (data.success) {
        setDialogOpen(false)
        fetchList()
      } else {
        setError(data.error || "Erreur lors de l'ajout.")
      }
    } catch {
      setError("Erreur réseau.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Gestion du personnel"
        subtitle="Secrétaires et professeurs. Chaque professeur dispose d'un calendrier (emploi du temps)."
        actionCards={[
          {
            title: "Ajouter un membre du personnel",
            description: "Créer un compte secrétaire, professeur ou chauffeur",
            icon: Plus,
            variant: "primary",
            onClick: handleOpenDialog,
          },
        ]}
      />

      <Card className="admin-data-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCog className="w-5 h-5" />
            Liste du personnel
          </CardTitle>
          <CardDescription>
            Filtrez par type puis consultez les informations de chaque membre.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="text-sm font-medium text-slate-600">Filtrer :</span>
            <Button
              variant={roleFilter === null ? "default" : "outline"}
              size="sm"
              onClick={() => setRoleFilter(null)}
            >
              Tous
            </Button>
            <Button
              variant={roleFilter === "SCOLARITE" ? "default" : "outline"}
              size="sm"
              onClick={() => setRoleFilter("SCOLARITE")}
            >
              Secrétaires
            </Button>
            <Button
              variant={roleFilter === "PROFESSEUR" ? "default" : "outline"}
              size="sm"
              onClick={() => setRoleFilter("PROFESSEUR")}
            >
              Professeurs
            </Button>
          </div>

          {isLoading ? (
            <div className="text-center py-8 text-slate-500">Chargement...</div>
          ) : list.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              Aucun membre du personnel pour ce filtre. Ajoutez un secrétaire ou un professeur.
            </div>
          ) : (
            <div className="space-y-3">
              {list.map((m) => {
                const moduleLabel =
                  m.role === "PROFESSEUR"
                    ? formatProfessorModulesSummary(m.modulesDetail, m.modules, m.department)
                    : ""
                return (
                <div key={m.id} className="border rounded-lg bg-slate-50/50 overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center">
                        <UserCog className="w-5 h-5 text-slate-600" />
                      </div>
                      <div>
                        <p className="font-medium text-slate-900">
                          {m.firstName} {m.lastName}
                        </p>
                        <p className="text-sm text-slate-500 flex items-center gap-1">
                          <Mail className="w-3.5 h-3.5" />
                          {m.email}
                        </p>
                        {m.phone && (
                          <p className="text-sm text-slate-500 flex items-center gap-1 mt-0.5">
                            <Phone className="w-3.5 h-3.5" />
                            {m.phone}
                          </p>
                        )}
                        {m.role === "PROFESSEUR" && (m.department || moduleLabel) && (
                          <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-1">
                            {m.department && (
                              <span className="flex items-center gap-1">
                                <Building2 className="w-3 h-3" />
                                {m.department}
                              </span>
                            )}
                            {moduleLabel && (
                              <span className="flex items-center gap-1">
                                <BookOpen className="w-3 h-3" />
                                {moduleLabel}
                              </span>
                            )}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {m.role === "PROFESSEUR" && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => toggleProfessorCalendar(m)}
                          className="gap-1.5"
                        >
                          <CalendarDays className="w-4 h-4" />
                          {expandedProfessorId === m.id ? (
                            <>Masquer le calendrier <ChevronUp className="w-4 h-4" /></>
                          ) : (
                            <>Voir le calendrier <ChevronDown className="w-4 h-4" /></>
                          )}
                        </Button>
                      )}
                      <Badge variant={m.role === "PROFESSEUR" ? "default" : "secondary"}>
                        {ROLE_LABELS[m.role] ?? m.role}
                      </Badge>
                    </div>
                  </div>
                  {m.role === "PROFESSEUR" && expandedProfessorId === m.id && (
                    <div className="border-t border-slate-200 bg-white p-4">
                      <p className="text-sm font-medium text-slate-700 mb-3 flex items-center gap-2">
                        <CalendarDays className="w-4 h-4 text-blue-600" />
                        Emploi du temps (séances assignées depuis la page Classes)
                      </p>
                      {scheduleLoadingId === m.id ? (
                        <div className="py-8 text-center text-slate-500">Chargement…</div>
                      ) : (
                        (() => {
                          const slots = professorSchedules[m.id] ?? []
                          if (slots.length === 0) {
                            return (
                              <p className="text-sm text-slate-500 py-4">
                                Aucun créneau assigné. Les créneaux ajoutés dans l&apos;emploi du temps d&apos;un groupe avec ce professeur apparaîtront ici automatiquement.
                              </p>
                            )
                          }
                          return (
                            <>
                              <DesktopOnlyTableNotice label="Cet emploi du temps" />
                              <div className="admin-table-wrap">
                              <table className="admin-table admin-table--grid">
                                <thead>
                                  <tr>
                                    <th className="w-16 text-left">Heure</th>
                                    {DAYS.map((d) => (
                                      <th key={d} className="min-w-[4rem]">{d}</th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody>
                                  {(() => {
                                    const axis = buildScheduleTimeAxis(slots)
                                    return axis.map((timeLabel, rowIndex) => (
                                    <tr key={timeLabel} className="border-b border-slate-100 last:border-b-0">
                                      <td className="border-r border-slate-200 p-1.5 text-slate-500 font-medium w-16">{timeLabel}</td>
                                      {DAYS.map((_dayLabel, dayIndex) =>
                                        (() => {
                                          const slot = slots.find(
                                            (s) =>
                                              s.dayOfWeek === dayIndex &&
                                              rowIndex >= timeToRowIndex(s.startTime, axis) &&
                                              rowIndex < timeToRowIndex(s.endTime, axis)
                                          )
                                          const isStart = slot && rowIndex === timeToRowIndex(slot.startTime, axis)
                                          if (slot && !isStart) return null
                                          if (slot && isStart) {
                                            const rowSpan = Math.max(
                                              1,
                                              timeToRowIndex(slot.endTime, axis) - timeToRowIndex(slot.startTime, axis)
                                            )
                                            return (
                                              <td
                                                key={dayIndex}
                                                rowSpan={rowSpan}
                                                className="border-r border-slate-200 p-0 align-top last:border-r-0"
                                              >
                                                <div className="flex h-full min-h-[2.5rem] flex-col rounded bg-blue-500/90 p-2 text-white shadow-sm">
                                                  <span className="font-semibold">{slot.subject}</span>
                                                  <span className="text-xs opacity-95">{slot.classe.name}</span>
                                                  {slot.room && <span className="text-xs opacity-95">{slot.room}</span>}
                                                  <span className="text-xs opacity-90">{slot.startTime} – {slot.endTime}</span>
                                                </div>
                                              </td>
                                            )
                                          }
                                          return <td key={dayIndex} className="border-r border-slate-100 p-1.5 last:border-r-0" />
                                        })()
                                      )}
                                    </tr>
                                  ))
                                  })()}
                                </tbody>
                              </table>
                            </div>
                            </>
                          )
                        })()
                      )}
                      <div className="mt-4 pt-4 border-t border-slate-200">
                        <p className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                          <Clock className="w-4 h-4 text-amber-600" />
                          Disponibilités (pour génération automatique de l&apos;emploi du temps)
                        </p>
                        <p className="text-xs text-slate-500 mb-3">
                          Créneaux où ce professeur peut être assigné. Utilisées par le bouton « Générer automatiquement » dans la page Classes.
                        </p>
                        {dispoLoadingId === m.id ? (
                          <div className="text-sm text-slate-500 py-2">Chargement…</div>
                        ) : (
                          <>
                            <ul className="space-y-1 mb-3">
                              {(professorDispos[m.id] ?? []).map((slot, idx) => (
                                <li key={idx} className="flex items-center justify-between text-sm bg-slate-50 rounded px-2 py-1.5">
                                  <span>{DAYS[slot.dayOfWeek]} {slot.startTime} – {slot.endTime}</span>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 w-7 p-0 text-slate-500 hover:text-red-600"
                                    onClick={() => removeDispoSlot(m.id, idx)}
                                    aria-label="Supprimer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </Button>
                                </li>
                              ))}
                              {(professorDispos[m.id] ?? []).length === 0 && (
                                <li className="text-sm text-slate-500 py-1">Aucun créneau. Ajoutez des créneaux ci-dessous.</li>
                              )}
                            </ul>
                            <div className="flex flex-wrap items-end gap-2 mb-2">
                              <div>
                                <Label className="text-xs">Jour</Label>
                                <select
                                  value={dispoForm.dayOfWeek}
                                  onChange={(e) => setDispoForm((p) => ({ ...p, dayOfWeek: parseInt(e.target.value, 10) }))}
                                  className="flex h-8 w-[110px] rounded-md border border-slate-200 bg-white px-2 py-1 text-sm"
                                >
                                  {DAYS.map((d, i) => (
                                    <option key={d} value={i}>{d}</option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <Label className="text-xs">Début</Label>
                                <select
                                  value={dispoForm.startTime}
                                  onChange={(e) => setDispoForm((p) => ({ ...p, startTime: e.target.value }))}
                                  className="flex h-8 w-[80px] rounded-md border border-slate-200 bg-white px-2 py-1 text-sm"
                                >
                                  {FORM_TIME_OPTIONS.map((t) => (
                                    <option key={t} value={t}>{t}</option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <Label className="text-xs">Fin</Label>
                                <select
                                  value={dispoForm.endTime}
                                  onChange={(e) => setDispoForm((p) => ({ ...p, endTime: e.target.value }))}
                                  className="flex h-8 w-[80px] rounded-md border border-slate-200 bg-white px-2 py-1 text-sm"
                                >
                                  {FORM_TIME_OPTIONS.map((t) => (
                                    <option key={t} value={t}>{t}</option>
                                  ))}
                                </select>
                              </div>
                              <Button type="button" variant="outline" size="sm" onClick={() => addDispoSlot(m.id)}>
                                <Plus className="w-3.5 h-3.5 mr-1" />
                                Ajouter
                              </Button>
                            </div>
                            <Button
                              size="sm"
                              disabled={dispoSavingId === m.id}
                              onClick={() => saveProfessorDispo(m.id)}
                            >
                              {dispoSavingId === m.id ? "Enregistrement…" : "Enregistrer les disponibilités"}
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <style dangerouslySetInnerHTML={{ __html: ".personnel-dialog::backdrop { background: rgba(0,0,0,0.5); } .personnel-dialog { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); margin: 0; }" }} />
      <dialog
        ref={dialogRef}
        onClose={() => setDialogOpen(false)}
        className="personnel-dialog w-[min(28rem,calc(100vw-2rem))] max-h-[85vh] overflow-y-auto rounded-lg border border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-center justify-between mb-2">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Ajouter un membre du personnel</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Choisissez le type (secrétaire ou professeur), puis renseignez les informations.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0"
            onClick={() => setDialogOpen(false)}
            aria-label="Fermer"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            {error && <p className="text-sm text-red-600">{error}</p>}
            <div>
              <Label>Type</Label>
              <select
                value={formRole}
                onChange={(e) => {
                  const v = e.target.value as "SCOLARITE" | "PROFESSEUR" | "DRIVER"
                  setFormRole(v)
                  if (v === "PROFESSEUR" && moduleRows.length === 0) setModuleRows([defaultModuleRow()])
                }}
                className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-blue-500/20 focus-visible:border-blue-500"
              >
                <option value="SCOLARITE">Secrétaire (scolarité)</option>
                <option value="PROFESSEUR">Professeur</option>
                <option value="DRIVER">Chauffeur (transport live)</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Prénom</Label>
                <Input
                  value={form.firstName}
                  onChange={(e) => setForm((p) => ({ ...p, firstName: e.target.value }))}
                  placeholder="Prénom"
                  required
                />
              </div>
              <div>
                <Label>Nom</Label>
                <Input
                  value={form.lastName}
                  onChange={(e) => setForm((p) => ({ ...p, lastName: e.target.value }))}
                  placeholder="Nom"
                  required
                />
              </div>
            </div>
            <div>
              <Label>Email (identifiant de connexion)</Label>
              <Input
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="email@ecole.ma"
                required
              />
            </div>
            <div>
              <Label>Mot de passe</Label>
              <Input
                type="password"
                value={form.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                placeholder="Min. 6 caractères"
                required
                minLength={6}
              />
            </div>
            <div>
              <Label>Téléphone (optionnel)</Label>
              <Input
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="Ex. +212 6 00 00 00 00"
              />
            </div>
            {formRole === "PROFESSEUR" && (
              <>
                <div>
                  <Label>Niveau / cycle (optionnel)</Label>
                  <p className="text-xs text-slate-500 mt-0.5 mb-1.5">
                    Utile surtout pour les profs déjà enregistrés avec une simple liste de modules (sans cases par matière) : tout est alors limité à ce cycle dans « Modules par année ». Si vous remplissez les matières ci-dessous avec les cases Primaire / Collège / Lycée, ce sont elles qui comptent.
                  </p>
                  <select
                    value={form.department}
                    onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
                    className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-blue-500/20 focus-visible:border-blue-500"
                  >
                    <option value="">Choisir un niveau (Primaire, Collège, Lycée — optionnel)</option>
                    {NIVEAUX.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Matières et cycles (optionnel)</Label>
                  <p className="text-xs text-slate-500">
                    Pour chaque matière, cochez Primaire, Collège et/ou Lycée : elle n&apos;apparaîtra que pour les groupes de ce cycle (ex. matière « Collège » uniquement sous les années collège dans Matières par année).
                  </p>
                  <div className="space-y-3 rounded-md border border-slate-200 bg-slate-50/50 p-3">
                    {moduleRows.map((row, idx) => (
                      <div key={idx} className="flex flex-col gap-2 rounded-md border border-slate-100 bg-white p-3">
                        <div className="flex flex-wrap items-end gap-2">
                          <div className="min-w-0 flex-1">
                            <Label className="text-xs">Matière</Label>
                            <Input
                              value={row.moduleName}
                              onChange={(e) =>
                                setModuleRows((prev) =>
                                  prev.map((r, i) => (i === idx ? { ...r, moduleName: e.target.value } : r))
                                )
                              }
                              placeholder="Ex. Mathématiques"
                              className="mt-1"
                            />
                          </div>
                          {moduleRows.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="shrink-0 text-slate-500 hover:text-red-600"
                              onClick={() => setModuleRows((prev) => prev.filter((_, i) => i !== idx))}
                            >
                              Retirer
                            </Button>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-3">
                          {NIVEAUX.map((n) => (
                            <label key={n} className="flex items-center gap-1.5 text-sm cursor-pointer">
                              <input
                                type="checkbox"
                                checked={row.niveaux.includes(n)}
                                onChange={() => {
                                  setModuleRows((prev) =>
                                    prev.map((r, i) => {
                                      if (i !== idx) return r
                                      const has = r.niveaux.includes(n)
                                      const next = has ? r.niveaux.filter((x) => x !== n) : [...r.niveaux, n]
                                      if (next.length === 0) return r
                                      return { ...r, niveaux: next as Niveau[] }
                                    })
                                  )
                                }}
                                className="rounded border-slate-300"
                              />
                              {n}
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setModuleRows((prev) => [...prev, defaultModuleRow()])}
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" />
                      Ajouter une matière
                    </Button>
                  </div>
                </div>
              </>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Annuler
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Ajout…" : "Ajouter"}
              </Button>
            </div>
          </form>
      </dialog>
    </div>
  )
}
