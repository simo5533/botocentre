"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { ClipboardList, Loader2, CheckCircle2, XCircle, MinusCircle, Clock } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { SectionHeader } from "@/components/ui/section-header"

const DAYS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"]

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
}

type StudentLatenessItem = {
  id: number
  date: string
  arrivalTime: string
  reason: string | null
  slot: AbsenceItem["slot"]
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

export function AbsencesSection() {
  const [absences, setAbsences] = useState<AbsenceItem[]>([])
  const [studentLateness, setStudentLateness] = useState<StudentLatenessItem[]>([])
  const [professorLateness, setProfessorLateness] = useState<ProfessorLatenessItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    fetch("/api/student/absences", { credentials: "include" })
      .then((res) => {
        if (!res.ok) throw new Error("Erreur chargement")
        return res.json()
      })
      .then((data) => {
        if (!cancelled && data.success) {
          setAbsences(Array.isArray(data.data?.absences) ? data.data.absences : [])
          setStudentLateness(Array.isArray(data.data?.studentLateness) ? data.data.studentLateness : [])
          setProfessorLateness(Array.isArray(data.data?.professorLateness) ? data.data.professorLateness : [])
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e.message || "Impossible de charger les absences.")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [])

  const total = absences.length
  const justifiedCount = absences.filter((a) => a.justified === true).length
  const unjustifiedCount = absences.filter((a) => a.justified === false).length
  const unknownCount = absences.filter((a) => a.justified == null).length

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <SectionHeader
        icon={ClipboardList}
        title="Mes absences et retards"
        description="Historique des absences et retards enregistrés (heure, jour, matière, motif)"
      />

      {loading ? (
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
          </CardContent>
        </Card>
      ) : error ? (
        <Card>
          <CardContent className="py-6 text-center text-red-600">{error}</CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-4 pb-4">
                <p className="text-sm text-slate-500">Total</p>
                <p className="text-2xl font-bold text-slate-900">{total}</p>
                <p className="text-xs text-slate-400">absence{total !== 1 ? "s" : ""}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 pb-4">
                <p className="text-sm text-slate-500">Justifiées</p>
                <p className="text-2xl font-bold text-blue-600">{justifiedCount}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 pb-4">
                <p className="text-sm text-slate-500">Non justifiées</p>
                <p className="text-2xl font-bold text-red-600">{unjustifiedCount}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 pb-4">
                <p className="text-sm text-slate-500">Non renseigné</p>
                <p className="text-2xl font-bold text-slate-500">{unknownCount}</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardContent className="p-0">
              {absences.length === 0 ? (
                <div className="py-12 text-center text-slate-500">
                  Aucune absence enregistrée.
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="portal-table-scroll hidden md:block">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/80">
                          <th className="whitespace-nowrap text-left py-3 px-4 font-medium text-slate-700">Date</th>
                          <th className="whitespace-nowrap text-left py-3 px-4 font-medium text-slate-700">Jour</th>
                          <th className="whitespace-nowrap text-left py-3 px-4 font-medium text-slate-700">Heure</th>
                          <th className="whitespace-nowrap text-left py-3 px-4 font-medium text-slate-700">Matière</th>
                          <th className="whitespace-nowrap text-left py-3 px-4 font-medium text-slate-700">Justifiée</th>
                        </tr>
                      </thead>
                      <tbody>
                        {absences.map((a) => (
                          <tr key={a.id} className="border-b border-slate-100 hover:bg-slate-50/50">
                            <td className="whitespace-nowrap py-3 px-4 text-slate-800">{formatDate(a.date)}</td>
                            <td className="py-3 px-4 text-slate-700">{dayNameFromDate(a.date)}</td>
                            <td className="whitespace-nowrap py-3 px-4 text-slate-700">
                              {a.slot.startTime} – {a.slot.endTime}
                            </td>
                            <td className="py-3 px-4 font-medium text-slate-800">{a.slot.subject || "—"}</td>
                            <td className="py-3 px-4">
                              {a.justified === true && (
                                <span className="inline-flex items-center gap-1 text-blue-600">
                                  <CheckCircle2 className="h-4 w-4" /> Oui
                                </span>
                              )}
                              {a.justified === false && (
                                <span className="inline-flex items-center gap-1 text-red-600">
                                  <XCircle className="h-4 w-4" /> Non
                                </span>
                              )}
                              {a.justified == null && (
                                <span className="inline-flex items-center gap-1 text-slate-500">
                                  <MinusCircle className="h-4 w-4" /> —
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="portal-table-mobile-list md:hidden px-3 pb-3">
                    {absences.map((a) => (
                      <div key={a.id} className="portal-table-mobile-card">
                        <p className="portal-table-mobile-card-title">{a.slot.subject || "—"}</p>
                        <p className="portal-table-mobile-card-meta">
                          {formatDate(a.date)} · {dayNameFromDate(a.date)} · {a.slot.startTime} – {a.slot.endTime}
                        </p>
                        <div className="mt-2">
                          {a.justified === true && (
                            <span className="inline-flex items-center gap-1 text-sm text-blue-600">
                              <CheckCircle2 className="h-4 w-4" /> Justifiée
                            </span>
                          )}
                          {a.justified === false && (
                            <span className="inline-flex items-center gap-1 text-sm text-red-600">
                              <XCircle className="h-4 w-4" /> Non justifiée
                            </span>
                          )}
                          {a.justified == null && (
                            <span className="inline-flex items-center gap-1 text-sm text-slate-500">
                              <MinusCircle className="h-4 w-4" /> Non renseigné
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {studentLateness.length > 0 && (
            <Card>
              <CardContent className="p-0">
                <div className="border-b border-slate-200 bg-amber-50/80 px-4 py-3">
                  <p className="flex items-center gap-2 text-sm font-semibold text-amber-900">
                    <Clock className="h-4 w-4" /> Mes retards
                  </p>
                </div>
                <div className="space-y-3">
                  <div className="portal-table-scroll hidden md:block">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/80">
                          <th className="whitespace-nowrap text-left py-3 px-4 font-medium text-slate-700">Date</th>
                          <th className="whitespace-nowrap text-left py-3 px-4 font-medium text-slate-700">Matière</th>
                          <th className="whitespace-nowrap text-left py-3 px-4 font-medium text-slate-700">Cours</th>
                          <th className="whitespace-nowrap text-left py-3 px-4 font-medium text-slate-700">Arrivée</th>
                          <th className="whitespace-nowrap text-left py-3 px-4 font-medium text-slate-700">Motif</th>
                        </tr>
                      </thead>
                      <tbody>
                        {studentLateness.map((r) => (
                          <tr key={r.id} className="border-b border-slate-100 hover:bg-slate-50/50">
                            <td className="whitespace-nowrap py-3 px-4 text-slate-800">{formatDate(r.date)}</td>
                            <td className="py-3 px-4 font-medium text-slate-800">{r.slot.subject || "—"}</td>
                            <td className="whitespace-nowrap py-3 px-4 text-slate-700">{r.slot.startTime} – {r.slot.endTime}</td>
                            <td className="whitespace-nowrap py-3 px-4 text-amber-700">{r.arrivalTime}</td>
                            <td className="py-3 px-4 text-slate-600">{r.reason?.trim() ? r.reason : "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="portal-table-mobile-list md:hidden px-3 pb-3">
                    {studentLateness.map((r) => (
                      <div key={r.id} className="portal-table-mobile-card">
                        <p className="portal-table-mobile-card-title">{r.slot.subject || "—"}</p>
                        <p className="portal-table-mobile-card-meta">
                          {formatDate(r.date)} · {r.slot.startTime} – {r.slot.endTime}
                        </p>
                        <p className="portal-table-mobile-card-meta">
                          Arrivée : {r.arrivalTime} · Motif : {r.reason?.trim() ? r.reason : "—"}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {professorLateness.length > 0 && (
            <Card>
              <CardContent className="p-0">
                <div className="border-b border-slate-200 bg-orange-50/80 px-4 py-3">
                  <p className="flex items-center gap-2 text-sm font-semibold text-orange-900">
                    <Clock className="h-4 w-4" /> Retards professeur
                  </p>
                </div>
                <div className="space-y-3">
                  <div className="portal-table-scroll hidden md:block">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/80">
                          <th className="whitespace-nowrap text-left py-3 px-4 font-medium text-slate-700">Date</th>
                          <th className="whitespace-nowrap text-left py-3 px-4 font-medium text-slate-700">Matière</th>
                          <th className="whitespace-nowrap text-left py-3 px-4 font-medium text-slate-700">Prévu</th>
                          <th className="whitespace-nowrap text-left py-3 px-4 font-medium text-slate-700">Arrivée prof</th>
                          <th className="whitespace-nowrap text-left py-3 px-4 font-medium text-slate-700">Motif</th>
                        </tr>
                      </thead>
                      <tbody>
                        {professorLateness.map((r) => (
                          <tr key={r.id} className="border-b border-slate-100 hover:bg-slate-50/50">
                            <td className="whitespace-nowrap py-3 px-4 text-slate-800">{formatDate(r.date)}</td>
                            <td className="py-3 px-4 font-medium text-slate-800">{r.slot.subject || "—"}</td>
                            <td className="whitespace-nowrap py-3 px-4 text-slate-700">{r.slot.startTime}</td>
                            <td className="whitespace-nowrap py-3 px-4 text-orange-700">{r.arrivalTime}</td>
                            <td className="py-3 px-4 text-slate-600">{r.reason?.trim() ? r.reason : "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="portal-table-mobile-list md:hidden px-3 pb-3">
                    {professorLateness.map((r) => (
                      <div key={r.id} className="portal-table-mobile-card">
                        <p className="portal-table-mobile-card-title">{r.slot.subject || "—"}</p>
                        <p className="portal-table-mobile-card-meta">
                          {formatDate(r.date)} · Prévu {r.slot.startTime} · Arrivée {r.arrivalTime}
                        </p>
                        <p className="portal-table-mobile-card-meta">
                          Motif : {r.reason?.trim() ? r.reason : "—"}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </motion.div>
  )
}
