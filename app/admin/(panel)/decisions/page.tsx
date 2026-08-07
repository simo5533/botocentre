/**
 * Admin – Décisions de fin d'année (passage / redoublement, orientation par note).
 * Calcul des décisions et liste.
 */

"use client"

import { useState, useEffect } from "react"
import { Calculator, Loader2, GraduationCap, List, CheckCircle } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Badge } from "@/frontend/components/ui/badge"
import { Input } from "@/frontend/components/ui/input"
import { PageHeader } from "@/frontend/components/admin-ui"

interface DecisionRow {
  id: number
  studentId: number
  schoolYear: string
  decision: string
  average: number | null
  targetAnnee: string | null
  pendingOrientationChoice: boolean
  student: {
    id: number
    firstName: string
    lastName: string
    email: string
    annee: string
    filiere: string | null
  }
}

export default function AdminDecisionsPage() {
  const [computing, setComputing] = useState(false)
  const [applying, setApplying] = useState(false)
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null)
  const [decisions, setDecisions] = useState<DecisionRow[]>([])
  const [listLoading, setListLoading] = useState(false)
  const [listSchoolYear, setListSchoolYear] = useState("")
  const [currentPeriod, setCurrentPeriod] = useState<string | null>(null)
  const [configSchoolYear, setConfigSchoolYear] = useState<string>("")
  const canComputeDecisions = currentPeriod === "fin_annee"

  const handleCompute = async () => {
    setComputing(true)
    setMessage(null)
    try {
      const res = await fetch("/api/admin/decisions/compute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({}),
      })
      const data = await res.json()
      if (data.success) {
        const d = data.data
        setMessage({
          type: "success",
          text: d?.message ?? `${d?.created ?? 0} créée(s), ${d?.updated ?? 0} mise(s) à jour. Année : ${(d?.schoolYear ?? configSchoolYear) || ""}.`,
        })
        if (configSchoolYear) fetchDecisions(configSchoolYear)
      } else {
        setMessage({ type: "error", text: data?.error ?? "Erreur lors du calcul" })
      }
    } catch {
      setMessage({ type: "error", text: "Erreur réseau" })
    } finally {
      setComputing(false)
    }
  }

  const handleApplyToStudents = async () => {
    const year = (listSchoolYear || configSchoolYear || "").trim()
    if (!year) return
    if (!confirm(`Appliquer les décisions à la fiche élève (année: ${year}) ? Cela va changer la classe/année (annee) des élèves.`)) return
    setApplying(true)
    setMessage(null)
    try {
      const res = await fetch("/api/admin/decisions/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ schoolYear: year }),
      })
      const data = await res.json()
      if (data.success) {
        setMessage({ type: "success", text: data.data?.message ?? "Décisions appliquées." })
        fetchDecisions(year).catch(() => {})
      } else {
        setMessage({ type: "error", text: data?.error ?? "Erreur lors de l'application" })
      }
    } catch {
      setMessage({ type: "error", text: "Erreur réseau" })
    } finally {
      setApplying(false)
    }
  }

  const fetchDecisions = async (year: string) => {
    if (!year.trim()) return
    setListLoading(true)
    try {
      const res = await fetch(`/api/admin/decisions?schoolYear=${encodeURIComponent(year.trim())}`, {
        credentials: "include",
      })
      const data = await res.json()
      if (data.success && Array.isArray(data.data?.decisions)) {
        setDecisions(data.data.decisions)
        setListSchoolYear(year.trim())
      } else {
        setDecisions([])
      }
    } catch {
      setDecisions([])
    } finally {
      setListLoading(false)
    }
  }

  useEffect(() => {
    fetch("/api/admin/config", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.data) {
          if (d.data.currentPeriod != null) setCurrentPeriod(d.data.currentPeriod)
          const year = d.data.currentSchoolYear ?? d.data.storedSchoolYear ?? ""
          if (year) {
            setConfigSchoolYear(year)
            setListSchoolYear(year)
            fetchDecisions(year).catch(() => {})
          }
        } else {
          setCurrentPeriod("1")
        }
      })
      .catch(() => setCurrentPeriod("1"))
  }, [])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Décisions de fin d'année"
        subtitle="Calculez les décisions (passage / redoublement) et l'orientation assignée selon les notes."
      />
      <div className="rounded-lg bg-slate-100 border border-slate-200 p-3 text-sm text-slate-700">
        <strong>Contrainte – Choix de filière obligatoire</strong> : à certains niveaux, une filière cible doit être assignée en cas de passage&nbsp;: après <strong>3ème année collège</strong> (choix du Tronc commun), après <strong>Tronc commun</strong> (choix de la 1ère Bac), après <strong>1ère Bac</strong> (choix de la 2ème Bac). Le système assigne automatiquement l&apos;option selon la meilleure note dans la matière responsable.
      </div>

      <Card className="admin-data-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="w-5 h-5" />
            Calculer les décisions
          </CardTitle>
          <CardDescription>
            La décision ne peut être prise qu&apos;après les deux semestres (S1 et S2) et une fois la période définie sur <strong>Fin d&apos;année</strong> dans Paramètres. Pour chaque élève ayant des notes validées pour S1 et S2 : moyenne annuelle calculée, puis décision (moyenne &lt; 10 → redoublement, ≥ 10 → passage). Les élèves avec un seul semestre sont ignorés. En cas de passage vers plusieurs options, l&apos;orientation est assignée automatiquement selon la contrainte suivante.
          </CardDescription>
          {currentPeriod != null && !canComputeDecisions && (
            <div className="mt-2 rounded-md bg-red-50 border border-red-200 p-3 text-sm text-red-800">
              <strong>Calcul des décisions désactivé</strong> : définissez d&apos;abord la période sur <strong>Fin d&apos;année (note globale)</strong> dans <strong>Admin → Paramètres</strong> (section Année scolaire, Période courante). Actuellement : {currentPeriod === "1" ? "Semestre 1" : currentPeriod === "2" ? "Semestre 2" : currentPeriod}.
            </div>
          )}
          <div className="mt-2 rounded-md bg-amber-50 border border-amber-200 p-3 text-sm text-amber-900">
            <strong>Contrainte choix auto</strong> : pour chaque filière possible, une matière responsable est définie (ex. Sciences Math → Mathématiques). Le système prend la <strong>meilleure note</strong> de l&apos;élève parmi ces matières et assigne la filière correspondante. Ex. si l&apos;élève a 14 en Maths, 12 en Sciences physiques, 11 en Sciences → filière assignée = 1ère Bac Sciences Mathématiques.
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-slate-600 mb-3">
            L&apos;année scolaire utilisée est celle définie dans <strong>Admin → Paramètres</strong> (Année scolaire).
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              onClick={handleCompute}
              disabled={computing || !canComputeDecisions}
              className="gap-2"
            >
              {computing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Calculator className="w-4 h-4" />}
              {computing ? "Calcul en cours…" : "Calculer les décisions"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleApplyToStudents}
              disabled={applying || decisions.length === 0}
              className="gap-2"
            >
              {applying ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
              {applying ? "Application…" : "Appliquer aux élèves"}
            </Button>
          </div>
          {message && (
            <p className={`text-sm mt-4 ${message.type === "error" ? "text-red-600" : "text-blue-600"}`}>
              {message.text}
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <List className="w-5 h-5" />
            Liste des décisions
          </CardTitle>
          <CardDescription>
            Décisions pour l&apos;année définie en paramètres ({configSchoolYear || "—"}). Vous pouvez consulter une autre année ci-dessous.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <label className="text-sm text-slate-600">Année :</label>
            <Input
              type="text"
              placeholder="ex. 2024-2025"
              value={listSchoolYear}
              onChange={(e) => setListSchoolYear(e.target.value)}
              className="w-36"
            />
            <Button variant="outline" onClick={() => fetchDecisions(listSchoolYear)} disabled={listLoading || !listSchoolYear.trim()}>
              {listLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Actualiser"}
            </Button>
          </div>
          {listLoading ? (
            <p className="text-slate-500 py-4 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              Chargement…
            </p>
          ) : decisions.length === 0 ? (
            <p className="text-slate-500 py-4">
              Aucune décision pour cette année. Lancez d&apos;abord le calcul ci-dessus.
            </p>
          ) : (
            <div className="space-y-3">
              <div className="admin-table-wrap hidden md:block">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Élève</th>
                      <th>Année actuelle</th>
                      <th>Décision</th>
                      <th>Moyenne</th>
                      <th>Orientation (classe cible)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {decisions.map((d) => (
                      <tr key={d.id}>
                        <td>
                          {d.student.firstName} {d.student.lastName}
                        </td>
                        <td>{d.student.annee?.trim() ? d.student.annee : "—"}</td>
                        <td>
                          {d.decision === "PASSAGE" ? (
                            <Badge className="bg-blue-600">Passage</Badge>
                          ) : (
                            <Badge variant="secondary">Redoublement</Badge>
                          )}
                        </td>
                        <td className="tabular-nums">{d.average != null ? d.average.toFixed(2) : "—"}</td>
                        <td className="font-medium text-slate-800">{d.targetAnnee ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="portal-table-mobile-list md:hidden">
                {decisions.map((d) => (
                  <div key={d.id} className="portal-table-mobile-card">
                    <p className="portal-table-mobile-card-title">
                      {d.student.firstName} {d.student.lastName}
                    </p>
                    <p className="portal-table-mobile-card-meta">
                      Année actuelle : {d.student.annee?.trim() ? d.student.annee : "—"}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {d.decision === "PASSAGE" ? (
                        <Badge className="bg-blue-600">Passage</Badge>
                      ) : (
                        <Badge variant="secondary">Redoublement</Badge>
                      )}
                      <span className="text-sm text-slate-600 tabular-nums">
                        Moyenne : {d.average != null ? d.average.toFixed(2) : "—"}
                      </span>
                    </div>
                    <p className="portal-table-mobile-card-meta mt-2">
                      Orientation : {d.targetAnnee ?? "—"}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
