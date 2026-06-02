/**
 * Admin – Modules par niveau (Primaire / Collège / Lycée)
 * Répartition des modules enseignés par classe (CP, 6ème, … Terminale) + coefficient pour le bulletin.
 */

"use client"

import { useState, useEffect } from "react"
import { BookOpen, Save, Loader2, GraduationCap, ChevronRight, BarChart3, CalendarDays, Clock3 } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Label } from "@/frontend/components/ui/label"
import { Checkbox } from "@/frontend/components/ui/checkbox"
import { Input } from "@/frontend/components/ui/input"
import { TOUTES_ANNEES, getNiveauForAnnee, type Niveau } from "@/lib/school-levels"
import { getNiveauxForModuleLabel } from "@/lib/professor-modules"
import { PageHeader } from "@/frontend/components/admin-ui/PageHeader"

const ANNEES: { key: string; label: string }[] = TOUTES_ANNEES.map((a) => ({ key: a, label: a }))

type ModuleAvecCoef = { moduleName: string; coefficient: number; heures: number; dureeSeanceHeures?: number }

interface ModulesParAnneeData {
  availableModules: string[]
  /** Par nom de module : cycles où au moins un prof l'enseigne */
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
      if (next[annee][moduleName] !== undefined) {
        delete next[annee][moduleName]
      } else {
        next[annee][moduleName] = 1
      }
      return next
    })
    setHeuresSelection((prev) => {
      const next = { ...prev, [annee]: { ...(prev[annee] ?? {}) } }
      if (next[annee][moduleName] !== undefined) {
        delete next[annee][moduleName]
      } else {
        next[annee][moduleName] = 1
      }
      return next
    })
    setDureeSeanceSelection((prev) => {
      const next = { ...prev, [annee]: { ...(prev[annee] ?? {}) } }
      if (next[annee][moduleName] !== undefined) {
        delete next[annee][moduleName]
      } else {
        next[annee][moduleName] = 1
      }
      return next
    })
  }

  const setCoefficient = (annee: string, moduleName: string, value: number) => {
    const coef = Math.max(1, Math.min(20, Math.round(value)) || 1)
    setSelection((prev) => ({
      ...prev,
      [annee]: { ...(prev[annee] ?? {}), [moduleName]: coef },
    }))
  }

  const isSelected = (annee: string, moduleName: string) =>
    (selection[annee] ?? {})[moduleName] !== undefined

  const getCoefficient = (annee: string, moduleName: string) =>
    (selection[annee] ?? {})[moduleName] ?? 1

  const setHeures = (annee: string, moduleName: string, value: number) => {
    const h = Math.max(1, Math.min(20, Math.round(value)) || 1)
    setHeuresSelection((prev) => ({
      ...prev,
      [annee]: { ...(prev[annee] ?? {}), [moduleName]: h },
    }))
  }

  const getHeures = (annee: string, moduleName: string) =>
    (heuresSelection[annee] ?? {})[moduleName] ?? 1

  const setDureeSeance = (annee: string, moduleName: string, value: number) => {
    const h = Math.max(1, Math.min(4, Math.round(value)) || 1)
    setDureeSeanceSelection((prev) => ({
      ...prev,
      [annee]: { ...(prev[annee] ?? {}), [moduleName]: h },
    }))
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
        setData({
          ...data,
          parAnnee: { ...data.parAnnee, [annee]: json.data?.modules ?? [] },
        })
      } else {
        setSaveError(json?.error ?? "Erreur lors de l'enregistrement")
      }
    } catch (e) {
      setSaveError("Erreur réseau. Vérifiez votre connexion.")
    } finally {
      setSavingAnnee(null)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
      </div>
    )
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

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Modules par classe"
        subtitle="Les matières proposées pour chaque classe proviennent des professeurs : seules les matières dont le cycle (Primaire, Collège ou Lycée) correspond à la classe apparaissent sous cette classe. Définissez le coefficient pour le bulletin (moyenne pondérée)."
      />
      {saveError && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">
          {saveError}
        </p>
      )}

      {availableModules.length === 0 ? (
        <Card>
          <CardContent className="py-8 sm:py-10 text-center text-slate-500">
            <BookOpen className="w-10 h-10 mx-auto mb-3 text-slate-300" />
            <p>Aucun module disponible.</p>
            <p className="text-sm mt-1">
              Ajoutez des professeurs avec leurs matières et cycles dans la page Personnel pour les afficher ici.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:gap-6 md:grid-cols-1">
          {ANNEES.map(({ key, label }) => (
            <Card key={key} className="admin-data-card overflow-hidden rounded-3xl border-slate-100/90">
              <CardHeader className="px-4 pb-3 pt-4 sm:px-6">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="inline-flex max-w-full items-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 px-4 py-2 text-white shadow-[0_6px_18px_rgba(37,99,235,0.35)]">
                        <GraduationCap className="h-4 w-4 shrink-0" />
                        <CardTitle className="truncate text-base font-semibold sm:text-lg">{label}</CardTitle>
                      </div>
                      <CardDescription className="mt-3 text-xs sm:text-sm">
                        Seules les matières dont au moins un prof a coché le cycle de cette classe sont listées. Cochez les modules, coefficient (bulletin), séances/semaine et durée par séance (h) pour la génération auto de l&apos;emploi du temps.
                      </CardDescription>
                    </div>
                  </div>
                  <Button
                    className="h-12 w-full rounded-full bg-gradient-to-r from-blue-600 to-blue-500 text-base font-semibold text-white shadow-[0_8px_26px_rgba(37,99,235,0.35)] hover:from-blue-700 hover:to-blue-600"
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
                </div>
              </CardHeader>
              <CardContent className="px-4 pb-4 sm:px-6 sm:pb-6">
                {modulesForClasse(key).length === 0 ? (
                  <p className="text-sm text-slate-500 py-2">
                    Aucune matière enregistrée pour le cycle de cette classe. Ajoutez un professeur qui enseigne une matière pour{" "}
                    <span className="font-medium">{getNiveauForAnnee(key) ?? "ce niveau"}</span> dans Personnel.
                  </p>
                ) : (
                  <div className="space-y-2.5 sm:space-y-3">
                    {modulesForClasse(key).map((moduleName) => (
                      <div
                        key={moduleName}
                        className="rounded-2xl border border-slate-100 bg-white p-3 shadow-[0_4px_16px_rgba(15,23,42,0.06)]"
                      >
                        <div className="flex items-center gap-2.5">
                          <Checkbox
                            id={`${key}-${moduleName}`}
                            className="h-6 w-6 rounded-md border-blue-300"
                            checked={isSelected(key, moduleName)}
                            onCheckedChange={() => toggleModule(key, moduleName)}
                          />
                          <Label
                            htmlFor={`${key}-${moduleName}`}
                            className="min-w-0 flex-1 cursor-pointer text-base font-semibold leading-snug text-slate-800"
                          >
                            {moduleName}
                          </Label>
                          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                        </div>
                        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                          <div className="flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50/50 px-2.5 py-2">
                            <BarChart3 className="h-4 w-4 text-blue-600" />
                            <Label htmlFor={`coef-${key}-${moduleName}`} className="text-xs text-slate-500">
                              Coef.
                            </Label>
                            <Input
                              id={`coef-${key}-${moduleName}`}
                              type="number"
                              min={1}
                              max={20}
                              className="h-7 w-16 border-0 bg-transparent px-1 text-right shadow-none"
                              value={isSelected(key, moduleName) ? getCoefficient(key, moduleName) : ""}
                              placeholder="—"
                              disabled={!isSelected(key, moduleName)}
                              onChange={(e) =>
                                setCoefficient(key, moduleName, Number(e.target.value))
                              }
                            />
                          </div>
                          <div className="flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50/50 px-2.5 py-2">
                            <CalendarDays className="h-4 w-4 text-blue-600" />
                            <Label htmlFor={`heures-${key}-${moduleName}`} className="text-xs text-slate-500">
                              Séances / sem.
                            </Label>
                            <Input
                              id={`heures-${key}-${moduleName}`}
                              type="number"
                              min={1}
                              max={20}
                              className="h-7 w-16 border-0 bg-transparent px-1 text-right shadow-none"
                              value={isSelected(key, moduleName) ? getHeures(key, moduleName) : ""}
                              placeholder="—"
                              disabled={!isSelected(key, moduleName)}
                              onChange={(e) =>
                                setHeures(key, moduleName, Number(e.target.value))
                              }
                              title="Nombre de séances par semaine"
                            />
                          </div>
                          <div className="flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50/50 px-2.5 py-2">
                            <Clock3 className="h-4 w-4 text-blue-600" />
                            <Label htmlFor={`duree-${key}-${moduleName}`} className="text-xs text-slate-500">
                              Durée (h)
                            </Label>
                            <Input
                              id={`duree-${key}-${moduleName}`}
                              type="number"
                              min={1}
                              max={4}
                              className="h-7 w-16 border-0 bg-transparent px-1 text-right shadow-none"
                              value={isSelected(key, moduleName) ? getDureeSeance(key, moduleName) : ""}
                              placeholder="—"
                              disabled={!isSelected(key, moduleName)}
                              onChange={(e) =>
                                setDureeSeance(key, moduleName, Number(e.target.value))
                              }
                              title="Durée de chaque séance en heures"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
