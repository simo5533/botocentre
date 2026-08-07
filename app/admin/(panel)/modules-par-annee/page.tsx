/**
 * Admin – Modules par niveau (Primaire / Collège / Lycée)
 */

"use client"

import { useState, useEffect, useMemo } from "react"
import { BookOpen, Save, Loader2, GraduationCap, ChevronRight, BarChart3, CalendarDays, Clock3 } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Label } from "@/frontend/components/ui/label"
import { Checkbox } from "@/frontend/components/ui/checkbox"
import { Input } from "@/frontend/components/ui/input"
import { TOUTES_ANNEES, getNiveauForAnnee, type Niveau } from "@/lib/school-levels"
import { getNiveauxForModuleLabel } from "@/lib/professor-modules"
import { PageHeader } from "@/frontend/components/admin-ui/PageHeader"

const ANNEES: { key: string; label: string }[] = TOUTES_ANNEES.map((a) => ({ key: a, label: a }))

const CYCLE_GROUPS: { label: string; niveau: Niveau }[] = [
  { label: "Primaire", niveau: "Primaire" },
  { label: "Collège", niveau: "Collège" },
  { label: "Lycée", niveau: "Lycée" },
]

type ModuleAvecCoef = { moduleName: string; coefficient: number; heures: number; dureeSeanceHeures?: number }

interface ModulesParAnneeData {
  availableModules: string[]
  moduleNiveaux: Record<string, Niveau[]>
  parAnnee: Record<string, ModuleAvecCoef[]>
}

export default function AdminModulesParAnneePage() {
  const [data, setData] = useState<ModulesParAnneeData | null>(null)
  const [loading, setLoading] = useState(true)
  const [savingAnnee, setSavingAnnee] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [selection, setSelection] = useState<Record<string, Record<string, number>>>({})
  const [heuresSelection, setHeuresSelection] = useState<Record<string, Record<string, number>>>({})
  const [dureeSeanceSelection, setDureeSeanceSelection] = useState<Record<string, Record<string, number>>>({})

  const fetchData = async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/admin/modules-par-annee", { credentials: "include" })
      const json = await res.json()
      if (json.success && json.data) {
        const d = json.data as ModulesParAnneeData
        setData({
          ...d,
          moduleNiveaux: d.moduleNiveaux ?? {},
          availableModules: Array.isArray(d.availableModules) ? d.availableModules : [],
          parAnnee: d.parAnnee ?? {},
        })
        const sel: Record<string, Record<string, number>> = {}
        const heuresSel: Record<string, Record<string, number>> = {}
        const dureeSel: Record<string, Record<string, number>> = {}
        for (const a of ANNEES) {
          const list = (json.data.parAnnee[a.key] ?? []) as ModuleAvecCoef[]
          sel[a.key] = {}
          heuresSel[a.key] = {}
          dureeSel[a.key] = {}
          for (const m of list) {
            sel[a.key][m.moduleName] = m.coefficient
            heuresSel[a.key][m.moduleName] = m.heures ?? 1
            dureeSel[a.key][m.moduleName] = Math.max(1, Math.min(4, m.dureeSeanceHeures ?? 1))
          }
        }
        setSelection(sel)
        setHeuresSelection(heuresSel)
        setDureeSeanceSelection(dureeSel)
      } else {
        setData({ availableModules: [], moduleNiveaux: {}, parAnnee: {} })
      }
    } catch {
      setData({ availableModules: [], moduleNiveaux: {}, parAnnee: {} })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const toggleModule = (annee: string, moduleName: string) => {
    setSelection((prev) => {
      const next = { ...prev, [annee]: { ...(prev[annee] ?? {}) } }
      if (next[annee][moduleName] !== undefined) delete next[annee][moduleName]
      else next[annee][moduleName] = 1
      return next
    })
    setHeuresSelection((prev) => {
      const next = { ...prev, [annee]: { ...(prev[annee] ?? {}) } }
      if (next[annee][moduleName] !== undefined) delete next[annee][moduleName]
      else next[annee][moduleName] = 1
      return next
    })
    setDureeSeanceSelection((prev) => {
      const next = { ...prev, [annee]: { ...(prev[annee] ?? {}) } }
      if (next[annee][moduleName] !== undefined) delete next[annee][moduleName]
      else next[annee][moduleName] = 1
      return next
    })
  }

  const setCoefficient = (annee: string, moduleName: string, value: number) => {
    const coef = Math.max(1, Math.min(20, Math.round(value)) || 1)
    setSelection((prev) => ({ ...prev, [annee]: { ...(prev[annee] ?? {}), [moduleName]: coef } }))
  }

  const isSelected = (annee: string, moduleName: string) =>
    (selection[annee] ?? {})[moduleName] !== undefined

  const getCoefficient = (annee: string, moduleName: string) =>
    (selection[annee] ?? {})[moduleName] ?? 1

  const setHeures = (annee: string, moduleName: string, value: number) => {
    const h = Math.max(1, Math.min(20, Math.round(value)) || 1)
    setHeuresSelection((prev) => ({ ...prev, [annee]: { ...(prev[annee] ?? {}), [moduleName]: h } }))
  }

  const getHeures = (annee: string, moduleName: string) =>
    (heuresSelection[annee] ?? {})[moduleName] ?? 1

  const setDureeSeance = (annee: string, moduleName: string, value: number) => {
    const h = Math.max(1, Math.min(4, Math.round(value)) || 1)
    setDureeSeanceSelection((prev) => ({ ...prev, [annee]: { ...(prev[annee] ?? {}), [moduleName]: h } }))
  }

  const getDureeSeance = (annee: string, moduleName: string) =>
    (dureeSeanceSelection[annee] ?? {})[moduleName] ?? 1

  const saveAnnee = async (annee: string) => {
    setSaveError(null)
    setSavingAnnee(annee)
    try {
      const coefs = selection[annee] ?? {}
      const heuresMap = heuresSelection[annee] ?? {}
      const dureeMap = dureeSeanceSelection[annee] ?? {}
      const modules = Object.entries(coefs).map(([moduleName, coefficient]) => ({
        moduleName,
        coefficient: Number(coefficient) || 1,
        heures: Number(heuresMap[moduleName]) || 1,
        dureeSeanceHeures: Math.max(1, Math.min(4, Number(dureeMap[moduleName]) || 1)),
      }))
      const res = await fetch("/api/admin/modules-par-annee", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ annee, modules }),
      })
      const json = await res.json().catch(() => ({ success: false, error: "Réponse invalide" }))
      if (res.ok && json.success && data) {
        setData({ ...data, parAnnee: { ...data.parAnnee, [annee]: json.data?.modules ?? [] } })
      } else {
        setSaveError(json?.error ?? "Erreur lors de l'enregistrement")
      }
    } catch {
      setSaveError("Erreur réseau. Vérifiez votre connexion.")
    } finally {
      setSavingAnnee(null)
    }
  }

  const availableModules = data?.availableModules ?? []
  const moduleNiveaux = data?.moduleNiveaux ?? {}

  const modulesForClasse = (anneeKey: string) => {
    const cycle = getNiveauForAnnee(anneeKey)
    if (!cycle) return availableModules
    return availableModules.filter((name) => {
      const nv = getNiveauxForModuleLabel(name, moduleNiveaux)
      return Boolean(nv?.length && nv.includes(cycle))
    })
  }

  const groupedAnnees = useMemo(
    () =>
      CYCLE_GROUPS.map((group) => ({
        ...group,
        annees: ANNEES.filter(({ key }) => getNiveauForAnnee(key) === group.niveau),
      })).filter((g) => g.annees.length > 0),
    [],
  )

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Modules par classe"
        subtitle="Définissez les matières, coefficients et séances pour chaque classe. Seules les matières enseignées par un professeur du même cycle apparaissent."
      />

      {saveError && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">{saveError}</p>
      )}

      {availableModules.length === 0 ? (
        <Card className="admin-data-card">
          <CardContent className="admin-empty-state py-12">
            <BookOpen className="mb-3 h-10 w-10 text-slate-300" />
            <p className="font-medium text-slate-700">Aucun module disponible</p>
            <p className="mt-1 max-w-md text-sm text-slate-500">
              Ajoutez des professeurs avec leurs matières et cycles dans Personnel.
            </p>
          </CardContent>
        </Card>
      ) : (
        groupedAnnees.map((group) => (
          <section key={group.niveau} className="space-y-3">
            <h2 className="admin-page-subtitle px-1 text-xs font-bold uppercase tracking-wider text-blue-600">
              {group.label}
            </h2>
            <div className="space-y-4">
              {group.annees.map(({ key, label }) => (
                <Card key={key} className="admin-data-card gap-0 overflow-hidden p-0">
                  <CardHeader className="admin-class-section-header rounded-none px-4 py-3.5 sm:px-5">
                    <CardTitle className="flex min-w-0 items-center gap-2.5 text-base font-semibold text-[#0B3A67] sm:text-lg">
                      <GraduationCap className="h-5 w-5 shrink-0 opacity-90" aria-hidden />
                      <span className="truncate">{label}</span>
                    </CardTitle>
                  </CardHeader>

                  <CardContent className="space-y-4 px-4 py-4 sm:px-5">
                    <p className="admin-class-section-hint">
                      Cochez les modules, le coefficient (bulletin), les séances/semaine et la durée (h) pour
                      l&apos;emploi du temps automatique.
                    </p>

                    {modulesForClasse(key).length === 0 ? (
                      <div className="admin-empty-state py-6">
                        <p className="text-sm text-slate-500">
                          Aucune matière pour le cycle{" "}
                          <span className="font-medium text-slate-700">{getNiveauForAnnee(key) ?? "—"}</span>.
                          Ajoutez un professeur dans Personnel.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {modulesForClasse(key).map((moduleName) => (
                          <div key={moduleName} className="admin-module-row">
                            <div className="flex items-center gap-2.5">
                              <Checkbox
                                id={`${key}-${moduleName}`}
                                className="h-5 w-5 rounded-md border-blue-300 data-[state=checked]:border-blue-600 data-[state=checked]:bg-blue-600"
                                checked={isSelected(key, moduleName)}
                                onCheckedChange={() => toggleModule(key, moduleName)}
                              />
                              <Label
                                htmlFor={`${key}-${moduleName}`}
                                className="min-w-0 flex-1 cursor-pointer text-sm font-semibold leading-snug text-slate-800 sm:text-base"
                              >
                                {moduleName}
                              </Label>
                              <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" aria-hidden />
                            </div>
                            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                              <div className="admin-module-field">
                                <BarChart3 className="h-4 w-4 shrink-0 text-blue-600" />
                                <Label htmlFor={`coef-${key}-${moduleName}`} className="text-xs text-slate-500">
                                  Coef.
                                </Label>
                                <Input
                                  id={`coef-${key}-${moduleName}`}
                                  type="number"
                                  min={1}
                                  max={20}
                                  className="h-7 w-14 border-0 bg-transparent px-1 text-right shadow-none"
                                  value={isSelected(key, moduleName) ? getCoefficient(key, moduleName) : ""}
                                  placeholder="—"
                                  disabled={!isSelected(key, moduleName)}
                                  onChange={(e) => setCoefficient(key, moduleName, Number(e.target.value))}
                                />
                              </div>
                              <div className="admin-module-field">
                                <CalendarDays className="h-4 w-4 shrink-0 text-blue-600" />
                                <Label htmlFor={`heures-${key}-${moduleName}`} className="text-xs text-slate-500">
                                  Séances/sem.
                                </Label>
                                <Input
                                  id={`heures-${key}-${moduleName}`}
                                  type="number"
                                  min={1}
                                  max={20}
                                  className="h-7 w-14 border-0 bg-transparent px-1 text-right shadow-none"
                                  value={isSelected(key, moduleName) ? getHeures(key, moduleName) : ""}
                                  placeholder="—"
                                  disabled={!isSelected(key, moduleName)}
                                  onChange={(e) => setHeures(key, moduleName, Number(e.target.value))}
                                />
                              </div>
                              <div className="admin-module-field">
                                <Clock3 className="h-4 w-4 shrink-0 text-blue-600" />
                                <Label htmlFor={`duree-${key}-${moduleName}`} className="text-xs text-slate-500">
                                  Durée (h)
                                </Label>
                                <Input
                                  id={`duree-${key}-${moduleName}`}
                                  type="number"
                                  min={1}
                                  max={4}
                                  className="h-7 w-14 border-0 bg-transparent px-1 text-right shadow-none"
                                  value={isSelected(key, moduleName) ? getDureeSeance(key, moduleName) : ""}
                                  placeholder="—"
                                  disabled={!isSelected(key, moduleName)}
                                  onChange={(e) => setDureeSeance(key, moduleName, Number(e.target.value))}
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>

                  <CardFooter className="admin-class-section-footer px-4 py-3 sm:px-5">
                    <Button
                      type="button"
                      className="admin-btn-primary"
                      onClick={() => saveAnnee(key)}
                      disabled={savingAnnee === key}
                    >
                      {savingAnnee === key ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="mr-2 h-4 w-4" />
                      )}
                      Enregistrer
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  )
}
