/**
 * Admin – Gestion des absences
 * Liste des absences par classe, avec indication justifiée / non justifiée
 */

"use client"

import { useState, useEffect, useMemo } from "react"
import { ClipboardList, GraduationCap, CheckCircle, XCircle, AlertTriangle, X } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Badge } from "@/frontend/components/ui/badge"
import { Label } from "@/frontend/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/frontend/components/ui/select"

const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"]
import { NIVEAUX, ANNEE_PAR_NIVEAU, type Niveau } from "@/lib/school-levels"

/** Valeur sentinelle pour les Select (Radix n’accepte pas la chaîne vide). */
const FILTER_NONE = "__aucun__"

interface AbsenceItem {
  id: number
  date: string
  justified: boolean | null
  slot: {
    id: number
    classId: number
    subject: string
    dayOfWeek: number
    startTime: string
    endTime: string
    classe: { id: number; name: string; annee?: string | null }
  }
  student: { id: number; firstName: string; lastName: string; email: string }
}

interface ClasseOption {
  id: number
  name: string
  annee?: string | null
  filiere?: string | null
}

export default function AdminAbsencesPage() {
  const [absences, setAbsences] = useState<AbsenceItem[]>([])
  const [classes, setClasses] = useState<ClasseOption[]>([])
  const [classFilter, setClassFilter] = useState<string>("")
  const [filterNiveau, setFilterNiveau] = useState<Niveau | null>(null)
  const [anneeFilter, setAnneeFilter] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const [absenceRules, setAbsenceRules] = useState<{ minAbsences: number; label: string }[]>([])

  useEffect(() => {
    fetch("/api/admin/classes", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.data)) {
          setClasses(
            d.data.map((c: { id: number; name: string; annee?: string | null; filiere?: string | null }) => ({
              id: c.id,
              name: c.name,
              annee: c.annee ?? null,
              filiere: c.filiere ?? null,
            })),
          )
        } else setClasses([])
      })
  }, [])

  useEffect(() => {
    fetch("/api/admin/config", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.data?.absenceRules)) setAbsenceRules(d.data.absenceRules)
      })
      .catch(() => {})
  }, [])

  const classesForSelect = useMemo(
    () =>
      classes.filter(
        (c) =>
          (!filterNiveau || c.filiere === filterNiveau) && (!anneeFilter || c.annee === anneeFilter),
      ),
    [classes, filterNiveau, anneeFilter],
  )

  useEffect(() => {
    if (!filterNiveau || !anneeFilter) {
      if (classFilter) setClassFilter("")
      return
    }
    if (classFilter && !classesForSelect.some((c) => String(c.id) === classFilter)) {
      setClassFilter("")
    }
  }, [filterNiveau, anneeFilter, classFilter, classesForSelect])

  useEffect(() => {
    if (!filterNiveau || !anneeFilter) {
      setAbsences([])
      setIsLoading(false)
      return
    }
    setIsLoading(true)
    const params = new URLSearchParams()
    params.set("annee", anneeFilter)
    params.set("filiere", filterNiveau)
    if (classFilter) params.set("classId", classFilter)
    fetch(`/api/admin/absences?${params.toString()}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.data)) setAbsences(d.data)
        else setAbsences([])
      })
      .finally(() => setIsLoading(false))
  }, [classFilter, anneeFilter, filterNiveau])

  const setJustified = async (absenceId: number, justified: boolean) => {
    setUpdatingId(absenceId)
    try {
      const res = await fetch(`/api/admin/absences/${absenceId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ justified }),
      })
      const data = await res.json()
      if (res.ok && data.success && data.data) {
        setAbsences((prev) =>
          prev.map((a) => (a.id === absenceId ? { ...a, justified: data.data.justified } : a))
        )
      }
    } finally {
      setUpdatingId(null)
    }
  }

  const groupedByClass = absences.reduce<Record<string, AbsenceItem[]>>((acc, a) => {
    const key = a.slot.classe.name
    if (!acc[key]) acc[key] = []
    acc[key].push(a)
    return acc
  }, {})

  // Comptage des absences non justifiées par étudiant (sur les données chargées)
  const countByStudent = absences
    .filter((a) => a.justified === false)
    .reduce<Record<number, { count: number; name: string }>>((acc, a) => {
      const id = a.student.id
      if (!acc[id]) acc[id] = { count: 0, name: `${a.student.firstName} ${a.student.lastName}` }
      acc[id].count += 1
      return acc
    }, {})

  // Pour chaque règle (seuil), étudiants qui l'atteignent (tri par seuil décroissant)
  const studentsByRule = [...absenceRules]
    .sort((a, b) => b.minAbsences - a.minAbsences)
    .map((rule) => ({
      rule,
      students: Object.entries(countByStudent)
        .filter(([, v]) => v.count >= rule.minAbsences)
        .map(([id, v]) => ({ id: Number(id), ...v })),
    }))
    .filter((g) => g.students.length > 0)

  const resetFilters = () => {
    setFilterNiveau(null)
    setAnneeFilter(null)
    setClassFilter("")
  }

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="portal-title flex items-center gap-2">
          <ClipboardList className="w-7 h-7" />
          Gestion des absences
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Consultez les absences par classe et indiquez si elles sont justifiées ou non.
        </p>
      </div>

      {absenceRules.length > 0 && studentsByRule.length > 0 && (
        <Card className="border-amber-200 bg-amber-50/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-800">
              <AlertTriangle className="w-5 h-5" />
              Seuils atteints (absences non justifiées)
            </CardTitle>
            <CardDescription>
              Étudiants concernés par les règles configurées (Paramètres → Règles d&apos;absences), selon les données affichées ci-dessous.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {studentsByRule.map(({ rule, students }) => (
                <div key={rule.minAbsences} className="rounded-lg border border-amber-200 bg-white p-3">
                  <p className="text-sm font-semibold text-amber-900 mb-2">
                    {rule.label} (≥ {rule.minAbsences} absences)
                  </p>
                  <ul className="text-sm text-slate-700 list-disc list-inside">
                    {students.map((s) => (
                      <li key={s.id}>
                        {s.name} — {s.count} absence{s.count > 1 ? "s" : ""} non justifiée{s.count > 1 ? "s" : ""}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="mb-6">
        <CardContent className="p-4">
          <p className="text-sm font-medium text-slate-900 mb-3">Filtres</p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4 lg:items-end">
            <div className="space-y-2">
              <Label htmlFor="abs-filtre-niveau">Niveau</Label>
              <Select
                value={filterNiveau ?? FILTER_NONE}
                onValueChange={(v) => {
                  if (v === FILTER_NONE) {
                    resetFilters()
                    return
                  }
                  setFilterNiveau(v as Niveau)
                  setAnneeFilter(null)
                  setClassFilter("")
                }}
              >
                <SelectTrigger id="abs-filtre-niveau" className="w-full">
                  <SelectValue placeholder="Choisir un niveau" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={FILTER_NONE}>Choisir un niveau</SelectItem>
                  {NIVEAUX.map((n) => (
                    <SelectItem key={n} value={n}>
                      {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="abs-filtre-annee">Année (classe)</Label>
              <Select
                value={anneeFilter ?? FILTER_NONE}
                disabled={!filterNiveau}
                onValueChange={(v) => {
                  if (v === FILTER_NONE) {
                    setAnneeFilter(null)
                    setClassFilter("")
                    return
                  }
                  setAnneeFilter(v)
                  setClassFilter("")
                }}
              >
                <SelectTrigger id="abs-filtre-annee" className="w-full">
                  <SelectValue placeholder="Choisir une année" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={FILTER_NONE}>Choisir une année</SelectItem>
                  {(filterNiveau ? ANNEE_PAR_NIVEAU[filterNiveau] : []).map((a) => (
                    <SelectItem key={a} value={a}>
                      {a}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="abs-filtre-section">Section (optionnel)</Label>
              <Select
                value={classFilter || FILTER_NONE}
                disabled={!filterNiveau || !anneeFilter}
                onValueChange={(v) => setClassFilter(v === FILTER_NONE ? "" : v)}
              >
                <SelectTrigger id="abs-filtre-section" className="w-full">
                  <SelectValue placeholder="Toutes les sections" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={FILTER_NONE}>Toutes les sections</SelectItem>
                  {classesForSelect.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.name}
                      {c.annee ? ` · ${c.annee}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button type="button" variant="outline" className="w-full lg:w-auto shrink-0" onClick={resetFilters}>
              <X className="w-4 h-4 mr-2" />
              Réinitialiser
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5" />
            Liste des absences
          </CardTitle>
          <CardDescription>
            Les données se chargent après le choix du <strong>niveau</strong> et de l&apos;<strong>année</strong>. Vous pouvez restreindre à une <strong>section</strong> (classe précise).
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!filterNiveau || !anneeFilter ? (
            <p className="text-slate-500 py-6 rounded-lg border border-dashed border-slate-200 bg-slate-50/80 px-4">
              Aucune donnée affichée : choisissez d&apos;abord un <strong>niveau</strong> et une <strong>année</strong>. Les absences ne sont chargées qu&apos;après cette sélection.
            </p>
          ) : isLoading ? (
            <p className="text-slate-500 py-6">Chargement…</p>
          ) : absences.length === 0 ? (
            <p className="text-slate-500 py-6">Aucune absence enregistrée pour ce filtre.</p>
          ) : (
            <div className="space-y-6">
              {Object.entries(groupedByClass).map(([className, list]) => (
                <div key={className}>
                  <h3 className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                    <GraduationCap className="w-4 h-4" />
                    {className}
                  </h3>
                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200">
                          <th className="text-left p-2 font-medium text-slate-600">Date</th>
                          <th className="text-left p-2 font-medium text-slate-600">Créneau</th>
                          <th className="text-left p-2 font-medium text-slate-600">Étudiant</th>
                          <th className="text-left p-2 font-medium text-slate-600">Statut</th>
                          <th className="text-left p-2 font-medium text-slate-600">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {list.map((a) => (
                          <tr key={a.id} className="border-b border-slate-100 last:border-b-0">
                            <td className="p-2 text-slate-700">{a.date}</td>
                            <td className="p-2">
                              {a.slot.subject} · {DAYS[a.slot.dayOfWeek]} {a.slot.startTime}–{a.slot.endTime}
                            </td>
                            <td className="p-2">
                              {a.student.firstName} {a.student.lastName}
                            </td>
                            <td className="p-2">
                              {a.justified === true && (
                                <Badge variant="default" className="bg-blue-600">Justifiée</Badge>
                              )}
                              {a.justified === false && (
                                <Badge variant="destructive">Non justifiée</Badge>
                              )}
                              {a.justified === null && (
                                <Badge variant="secondary">Non renseigné</Badge>
                              )}
                            </td>
                            <td className="p-2">
                              <div className="flex gap-1">
                                <Button
                                  size="sm"
                                  variant={a.justified === true ? "default" : "outline"}
                                  className="h-7 text-xs"
                                  disabled={updatingId === a.id}
                                  onClick={() => setJustified(a.id, true)}
                                >
                                  <CheckCircle className="w-3.5 h-3.5 mr-1" />
                                  Justifiée
                                </Button>
                                <Button
                                  size="sm"
                                  variant={a.justified === false ? "destructive" : "outline"}
                                  className="h-7 text-xs"
                                  disabled={updatingId === a.id}
                                  onClick={() => setJustified(a.id, false)}
                                >
                                  <XCircle className="w-3.5 h-3.5 mr-1" />
                                  Non justifiée
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
