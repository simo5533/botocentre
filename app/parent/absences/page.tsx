"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { ClipboardList, Loader2, CheckCircle2, XCircle, MinusCircle, Clock } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Label } from "@/frontend/components/ui/label"
import { PortalPageContent } from "@/frontend/components/portal/PortalPageContent"

const selectClass = "mt-1 h-9 w-full max-w-xs rounded-lg border border-slate-200 bg-white px-3 text-sm"
const cardClass = "rounded-xl border-slate-200/80 shadow-sm"

const DAYS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"]

type StudentOption = { id: number; firstName: string; lastName: string; classe: { name: string } | null }
type AbsenceItem = {
  id: number
  date: string
  justified: boolean | null
  slot: {
    id: number
    dayOfWeek: number
    startTime: string
    endTime: string
    subject: string
    room: string | null
    classe: { name: string } | null
  }
  student?: { id: number; firstName: string; lastName: string; classe: { name: string } | null }
}

type StudentLatenessItem = {
  id: number
  date: string
  arrivalTime: string
  reason: string | null
  slot: AbsenceItem["slot"]
  student?: AbsenceItem["student"]
}

type ProfessorLatenessItem = {
  id: number
  date: string
  arrivalTime: string
  reason: string | null
  slot: AbsenceItem["slot"]
  professor: { firstName: string | null; lastName: string | null }
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr + "T12:00:00")
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })
}

function dayNameFromDate(dateStr: string): string {
  const d = new Date(dateStr + "T12:00:00")
  return DAYS[d.getDay()]
}

export default function ParentAbsencesPage() {
  const router = useRouter()
  const [students, setStudents] = useState<StudentOption[]>([])
  const [absences, setAbsences] = useState<AbsenceItem[]>([])
  const [studentLateness, setStudentLateness] = useState<StudentLatenessItem[]>([])
  const [professorLateness, setProfessorLateness] = useState<ProfessorLatenessItem[]>([])
  const [selectedStudentId, setSelectedStudentId] = useState<string>("all")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const parentAuthHeaders = (): HeadersInit => {
    if (typeof window === "undefined") return {}
    const token = sessionStorage.getItem("parent-token")
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  useEffect(() => {
    fetch("/api/parent/me", { credentials: "include", headers: parentAuthHeaders() })
      .then((r) => {
        if (!r.ok) throw new Error("Non autorisé")
        return r.json()
      })
      .then((d) => {
        if (d.success && d.data?.parent?.students) {
          setStudents(d.data.parent.students)
        }
      })
      .catch(() => router.replace("/parent/login"))
      .finally(() => setLoading(false))
  }, [router])

  useEffect(() => {
    if (students.length === 0) return
    const url = selectedStudentId === "all"
      ? "/api/parent/absences"
      : `/api/parent/absences?studentId=${selectedStudentId}`
    setLoading(true)
    setError(null)
    fetch(url, { credentials: "include", headers: parentAuthHeaders() })
      .then((r) => {
        if (!r.ok) throw new Error("Erreur chargement")
        return r.json()
      })
      .then((d) => {
        if (d.success) {
          setAbsences(Array.isArray(d.data?.absences) ? d.data.absences : [])
          setStudentLateness(Array.isArray(d.data?.studentLateness) ? d.data.studentLateness : [])
          setProfessorLateness(Array.isArray(d.data?.professorLateness) ? d.data.professorLateness : [])
        }
      })
      .catch((e) => setError(e.message || "Impossible de charger les absences."))
      .finally(() => setLoading(false))
  }, [students.length, selectedStudentId])

  const total = absences.length
  const justifiedCount = absences.filter((a) => a.justified === true).length
  const unjustifiedCount = absences.filter((a) => a.justified === false).length
  const unknownCount = absences.filter((a) => a.justified == null).length

  if (loading && students.length === 0) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-blue-500/30 border-t-blue-600" />
        <p className="mt-4 text-slate-500">Chargement…</p>
      </div>
    )
  }

  return (
    <PortalPageContent
      title="Absences et retards"
      subtitle="Consultez les absences, retards élèves et retards professeur de vos enfants."
      backHref="/parent/dashboard"
      backLabel="Retour au tableau de bord"
      leading={
        <span className="inline-flex rounded-lg bg-blue-100 p-1.5">
          <ClipboardList className="h-5 w-5 text-blue-600" />
        </span>
      }
    >
      {students.length > 0 && (
        <Card className={cardClass}>
          <CardContent className="pt-4">
            <Label className="text-sm font-medium text-slate-700">Enfant</Label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className={selectClass}
            >
              <option value="all">Tous les enfants</option>
              {students.map((s) => (
                <option key={s.id} value={String(s.id)}>
                  {s.firstName} {s.lastName}
                  {s.classe ? ` — ${s.classe.name}` : ""}
                </option>
              ))}
            </select>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card className={cardClass}>
          <CardContent className="pt-4 pb-4">
            <p className="text-sm text-slate-500">Total</p>
            <p className="mt-0.5 text-2xl font-bold text-slate-900">{total}</p>
            <p className="text-xs text-slate-400">absence{total !== 1 ? "s" : ""}</p>
          </CardContent>
        </Card>
        <Card className={cardClass}>
          <CardContent className="pt-4 pb-4">
            <p className="text-sm text-slate-500">Justifiées</p>
            <p className="mt-0.5 text-2xl font-bold text-blue-600">{justifiedCount}</p>
          </CardContent>
        </Card>
        <Card className={cardClass}>
          <CardContent className="pt-4 pb-4">
            <p className="text-sm text-slate-500">Non justifiées</p>
            <p className="mt-0.5 text-2xl font-bold text-red-600">{unjustifiedCount}</p>
          </CardContent>
        </Card>
        <Card className={cardClass}>
          <CardContent className="pt-4 pb-4">
            <p className="text-sm text-slate-500">Non renseigné</p>
            <p className="mt-0.5 text-2xl font-bold text-slate-500">{unknownCount}</p>
          </CardContent>
        </Card>
      </div>

      <Card className={`${cardClass} overflow-hidden`}>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <span className="rounded-lg bg-blue-100 p-1.5">
              <ClipboardList className="h-4 w-4 text-blue-600" />
            </span>
            Détail des absences
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {error ? (
            <div className="mx-4 mb-4 rounded-lg bg-red-50/50 py-8 text-center text-red-600">{error}</div>
          ) : loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
            </div>
          ) : absences.length === 0 ? (
            <div className="mx-4 mb-4 rounded-lg bg-slate-50/50 py-12 text-center text-slate-500">
              Aucune absence enregistrée.
            </div>
          ) : (
            <div className="portal-table-scroll">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80">
                    {selectedStudentId === "all" && (
                      <th className="px-4 py-3 text-left font-medium text-slate-700">Enfant</th>
                    )}
                    <th className="px-4 py-3 text-left font-medium text-slate-700">Date</th>
                    <th className="px-4 py-3 text-left font-medium text-slate-700">Jour</th>
                    <th className="px-4 py-3 text-left font-medium text-slate-700">Heure</th>
                    <th className="px-4 py-3 text-left font-medium text-slate-700">Matière</th>
                    <th className="px-4 py-3 text-left font-medium text-slate-700">Justifiée</th>
                  </tr>
                </thead>
                <tbody>
                  {absences.map((a) => (
                    <tr key={a.id} className="border-b border-slate-100 transition-colors hover:bg-slate-50/50">
                      {selectedStudentId === "all" && a.student && (
                        <td className="px-4 py-3 font-medium text-slate-700">
                          {a.student.firstName} {a.student.lastName}
                        </td>
                      )}
                      <td className="px-4 py-3 text-slate-800">{formatDate(a.date)}</td>
                      <td className="px-4 py-3 text-slate-700">{dayNameFromDate(a.date)}</td>
                      <td className="px-4 py-3 text-slate-700">
                        {a.slot.startTime} – {a.slot.endTime}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800">{a.slot.subject || "—"}</td>
                      <td className="px-4 py-3">
                        {a.justified === true && (
                          <span className="inline-flex items-center gap-1.5 font-medium text-blue-600">
                            <CheckCircle2 className="h-4 w-4 shrink-0" /> Oui
                          </span>
                        )}
                        {a.justified === false && (
                          <span className="inline-flex items-center gap-1.5 font-medium text-red-600">
                            <XCircle className="h-4 w-4 shrink-0" /> Non
                          </span>
                        )}
                        {a.justified == null && (
                          <span className="inline-flex items-center gap-1.5 text-slate-500">
                            <MinusCircle className="h-4 w-4 shrink-0" /> —
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {studentLateness.length > 0 && (
        <Card className={`${cardClass} overflow-hidden`}>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <span className="rounded-lg bg-amber-100 p-1.5">
                <Clock className="h-4 w-4 text-amber-600" />
              </span>
              Retards élèves
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="portal-table-scroll">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80">
                    {selectedStudentId === "all" && (
                      <th className="px-4 py-3 text-left font-medium text-slate-700">Enfant</th>
                    )}
                    <th className="px-4 py-3 text-left font-medium text-slate-700">Date</th>
                    <th className="px-4 py-3 text-left font-medium text-slate-700">Matière</th>
                    <th className="px-4 py-3 text-left font-medium text-slate-700">Arrivée</th>
                    <th className="px-4 py-3 text-left font-medium text-slate-700">Motif</th>
                  </tr>
                </thead>
                <tbody>
                  {studentLateness.map((r) => (
                    <tr key={r.id} className="border-b border-slate-100 transition-colors hover:bg-slate-50/50">
                      {selectedStudentId === "all" && r.student && (
                        <td className="px-4 py-3 font-medium text-slate-700">
                          {r.student.firstName} {r.student.lastName}
                        </td>
                      )}
                      <td className="px-4 py-3 text-slate-800">{formatDate(r.date)}</td>
                      <td className="px-4 py-3 font-medium text-slate-800">{r.slot.subject}</td>
                      <td className="px-4 py-3 text-amber-700">{r.arrivalTime}</td>
                      <td className="px-4 py-3 text-slate-600">{r.reason ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {professorLateness.length > 0 && (
        <Card className={`${cardClass} overflow-hidden`}>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <span className="rounded-lg bg-orange-100 p-1.5">
                <Clock className="h-4 w-4 text-orange-600" />
              </span>
              Retards professeur
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="portal-table-scroll">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80">
                    <th className="px-4 py-3 text-left font-medium text-slate-700">Date</th>
                    <th className="px-4 py-3 text-left font-medium text-slate-700">Matière</th>
                    <th className="px-4 py-3 text-left font-medium text-slate-700">Prévu</th>
                    <th className="px-4 py-3 text-left font-medium text-slate-700">Arrivée prof</th>
                    <th className="px-4 py-3 text-left font-medium text-slate-700">Motif</th>
                  </tr>
                </thead>
                <tbody>
                  {professorLateness.map((r) => (
                    <tr key={r.id} className="border-b border-slate-100 transition-colors hover:bg-slate-50/50">
                      <td className="px-4 py-3 text-slate-800">{formatDate(r.date)}</td>
                      <td className="px-4 py-3 font-medium text-slate-800">{r.slot.subject}</td>
                      <td className="px-4 py-3 text-slate-700">{r.slot.startTime}</td>
                      <td className="px-4 py-3 text-orange-700">{r.arrivalTime}</td>
                      <td className="px-4 py-3 text-slate-600">{r.reason ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </PortalPageContent>
  )
}
