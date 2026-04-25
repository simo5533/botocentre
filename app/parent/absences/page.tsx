"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ClipboardList, LogOut, Loader2, CheckCircle2, XCircle, MinusCircle, ArrowLeft } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/frontend/components/ui/card"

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
        }
      })
      .catch((e) => setError(e.message || "Impossible de charger les absences."))
      .finally(() => setLoading(false))
  }, [students.length, selectedStudentId])

  const total = absences.length
  const justifiedCount = absences.filter((a) => a.justified === true).length
  const unjustifiedCount = absences.filter((a) => a.justified === false).length
  const unknownCount = absences.filter((a) => a.justified == null).length

  const handleLogout = () => {
    if (typeof window !== "undefined") sessionStorage.removeItem("parent-token")
    fetch("/api/parent/auth/logout", { method: "POST", credentials: "include" }).then(() =>
      router.replace("/parent/login")
    )
  }

  if (loading && students.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/20 to-slate-50">
        <div className="w-10 h-10 border-2 border-blue-500/30 border-t-blue-600 rounded-full animate-spin" />
        <p className="mt-4 text-slate-500">Chargement…</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/20 to-slate-50">
      <header className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm border-b border-slate-200/80 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/parent/dashboard"
              className="flex items-center gap-2 text-sm text-slate-600 hover:text-blue-600 font-medium transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Retour
            </Link>
            <div className="h-5 w-px bg-slate-200" />
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-blue-100">
                <ClipboardList className="w-5 h-5 text-blue-600" />
              </div>
              <span className="portal-title">Absences</span>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleLogout}
            className="rounded-lg border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            <LogOut className="w-4 h-4 mr-1.5" />
            Déconnexion
          </Button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-6 space-y-6">
        {students.length > 0 && (
          <Card className="rounded-xl border-slate-200/80 shadow-sm">
            <CardContent className="pt-4 pb-4">
              <label className="text-sm font-medium text-slate-700 block mb-2">Enfant</label>
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="flex h-10 w-full max-w-xs rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-300"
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

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card className="rounded-xl border-slate-200/80 shadow-sm">
            <CardContent className="pt-4 pb-4">
              <p className="text-sm text-slate-500">Total</p>
              <p className="text-2xl font-bold text-slate-900 mt-0.5">{total}</p>
              <p className="text-xs text-slate-400">absence{total !== 1 ? "s" : ""}</p>
            </CardContent>
          </Card>
          <Card className="rounded-xl border-slate-200/80 shadow-sm">
            <CardContent className="pt-4 pb-4">
              <p className="text-sm text-slate-500">Justifiées</p>
              <p className="text-2xl font-bold text-blue-600 mt-0.5">{justifiedCount}</p>
            </CardContent>
          </Card>
          <Card className="rounded-xl border-slate-200/80 shadow-sm">
            <CardContent className="pt-4 pb-4">
              <p className="text-sm text-slate-500">Non justifiées</p>
              <p className="text-2xl font-bold text-red-600 mt-0.5">{unjustifiedCount}</p>
            </CardContent>
          </Card>
          <Card className="rounded-xl border-slate-200/80 shadow-sm">
            <CardContent className="pt-4 pb-4">
              <p className="text-sm text-slate-500">Non renseigné</p>
              <p className="text-2xl font-bold text-slate-500 mt-0.5">{unknownCount}</p>
            </CardContent>
          </Card>
        </div>

        <Card className="rounded-xl border-slate-200/80 shadow-sm overflow-hidden">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-blue-100">
                <ClipboardList className="w-4 h-4 text-blue-600" />
              </span>
              Détail des absences
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {error ? (
              <div className="py-8 text-center text-red-600 bg-red-50/50 mx-4 mb-4 rounded-lg">{error}</div>
            ) : loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
              </div>
            ) : absences.length === 0 ? (
              <div className="py-12 text-center text-slate-500 bg-slate-50/50 mx-4 mb-4 rounded-lg">Aucune absence enregistrée.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80">
                      {selectedStudentId === "all" && (
                        <th className="text-left py-3 px-4 font-medium text-slate-700">Enfant</th>
                      )}
                      <th className="text-left py-3 px-4 font-medium text-slate-700">Date</th>
                      <th className="text-left py-3 px-4 font-medium text-slate-700">Jour</th>
                      <th className="text-left py-3 px-4 font-medium text-slate-700">Heure</th>
                      <th className="text-left py-3 px-4 font-medium text-slate-700">Matière</th>
                      <th className="text-left py-3 px-4 font-medium text-slate-700">Justifiée</th>
                    </tr>
                  </thead>
                  <tbody>
                    {absences.map((a) => (
                      <tr key={a.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors">
                        {selectedStudentId === "all" && a.student && (
                          <td className="py-3 px-4 text-slate-700 font-medium">
                            {a.student.firstName} {a.student.lastName}
                          </td>
                        )}
                        <td className="py-3 px-4 text-slate-800">{formatDate(a.date)}</td>
                        <td className="py-3 px-4 text-slate-700">{dayNameFromDate(a.date)}</td>
                        <td className="py-3 px-4 text-slate-700">
                          {a.slot.startTime} – {a.slot.endTime}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-800">{a.slot.subject}</td>
                        <td className="py-3 px-4">
                          {a.justified === true && (
                            <span className="inline-flex items-center gap-1.5 text-blue-600 font-medium">
                              <CheckCircle2 className="h-4 w-4 shrink-0" /> Oui
                            </span>
                          )}
                          {a.justified === false && (
                            <span className="inline-flex items-center gap-1.5 text-red-600 font-medium">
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
      </main>
    </div>
  )
}
