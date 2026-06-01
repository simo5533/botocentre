"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { GraduationCap, LogOut, CalendarDays, Users, Loader2, ClipboardList, Save, Bell, UserX, Send, FileText, Mail, Compass } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"
import { Checkbox } from "@/frontend/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/frontend/components/ui/dropdown-menu"
import { useRef } from "react"
import { SCHEDULE_DISPLAY_TIME_OPTIONS } from "@/lib/schedule-config"

const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"] as const
const TIME_OPTIONS = [...SCHEDULE_DISPLAY_TIME_OPTIONS] as string[]

function timeToRow(t: string): number {
  const i = TIME_OPTIONS.indexOf(t)
  return i >= 0 ? i : 0
}

type ProfInfo = { id: number; email: string; firstName: string | null; lastName: string | null; modules: string | null }
type ClasseWithStudents = {
  id: number
  name: string
  annee: string | null
  students: { id: number; firstName: string; lastName: string; email: string; registrationNumber: string | null }[]
}
type Slot = {
  id: number
  dayOfWeek: number
  startTime: string
  endTime: string
  subject: string
  room: string | null
  classe: { id: number; name: string; annee: string | null }
}

type ProfNotif = { id: number; type: string; title: string; message: string | null; linkUrl: string | null; readAt: string | null; createdAt: string }

export default function ProfDashboardPage() {
  const router = useRouter()
  const [prof, setProf] = useState<ProfInfo | null>(null)
  const [classes, setClasses] = useState<ClasseWithStudents[]>([])
  const [schedule, setSchedule] = useState<Slot[]>([])
  const [loading, setLoading] = useState(true)
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifications, setNotifications] = useState<ProfNotif[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [notifLoading, setNotifLoading] = useState(false)
  const [notifError, setNotifError] = useState<string | null>(null)
  const [gradesClassId, setGradesClassId] = useState<number | "">("")
  const [gradesModule, setGradesModule] = useState("")
  const [gradesSemester, setGradesSemester] = useState<1 | 2>(1)
  const [gradesNumGrades, setGradesNumGrades] = useState(1)
  const [gradesConfigSet, setGradesConfigSet] = useState(false)
  const [gradesRows, setGradesRows] = useState<{ id: number; firstName: string; lastName: string; grades: { gradeIndex: number; value: number }[] }[]>([])
  const [gradesLoading, setGradesLoading] = useState(false)
  const [gradesSaving, setGradesSaving] = useState(false)
  const [gradesConfigSaving, setGradesConfigSaving] = useState(false)
  const [gradesError, setGradesError] = useState("")
  const [gradesSuccess, setGradesSuccess] = useState("")
  const [gradesNumGradesInput, setGradesNumGradesInput] = useState("1")
  const [absenceDialogOpen, setAbsenceDialogOpen] = useState(false)
  const [absenceSlot, setAbsenceSlot] = useState<Slot | null>(null)
  const [absenceDate, setAbsenceDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [absentStudentIds, setAbsentStudentIds] = useState<number[]>([])
  const [absenceLoading, setAbsenceLoading] = useState(false)
  const [absenceSavingId, setAbsenceSavingId] = useState<number | null>(null)
  const absenceDialogRef = useRef<HTMLDialogElement>(null)

  const [reportClassId, setReportClassId] = useState<number | "">("")
  const [reportStudentId, setReportStudentId] = useState<number | "">("")
  const [reportWholeClass, setReportWholeClass] = useState(false)
  const [reportSummary, setReportSummary] = useState("")
  const [reportBody, setReportBody] = useState("")
  const [reportSubmitting, setReportSubmitting] = useState(false)
  const [reportFeedback, setReportFeedback] = useState<{ ok: boolean; text: string } | null>(null)

  const [pmClassId, setPmClassId] = useState<number | "">("")
  const [pmStudentId, setPmStudentId] = useState<number | "">("")
  const [pmSubject, setPmSubject] = useState("")
  const [pmBody, setPmBody] = useState("")
  const [pmSending, setPmSending] = useState(false)
  const [pmFeedback, setPmFeedback] = useState<{ ok: boolean; text: string } | null>(null)

  useEffect(() => {
    fetch("/api/prof/auth/me", { credentials: "include" })
      .then((r) => {
        if (!r.ok) throw new Error("Non authentifié")
        return r.json()
      })
      .then((d) => {
        if (d.success && d.data?.prof) setProf(d.data.prof)
      })
      .catch(() => router.replace("/prof/login"))
      .finally(() => setLoading(false))
  }, [router])

  useEffect(() => {
    if (!prof) return
    Promise.all([
      fetch("/api/prof/classes", { credentials: "include" }).then((r) => r.json()),
      fetch("/api/prof/schedule", { credentials: "include" }).then((r) => r.json()),
    ]).then(([classesRes, scheduleRes]) => {
      if (classesRes.success && Array.isArray(classesRes.data)) setClasses(classesRes.data)
      if (scheduleRes.success && Array.isArray(scheduleRes.data)) setSchedule(scheduleRes.data)
    })
  }, [prof])

  const fetchNotifications = async () => {
    setNotifError(null)
    setNotifLoading(true)
    try {
      const res = await fetch("/api/prof/notifications", { credentials: "include" })
      const data = await res.json()
      if (res.ok && data?.success && data?.data) {
        setNotifications(data.data.notifications ?? [])
        setUnreadCount(data.data.unreadCount ?? 0)
      } else {
        setNotifError(res.status === 401 ? "Session expirée. Reconnectez-vous." : "Impossible de charger les notifications.")
      }
    } catch {
      setNotifError("Impossible de charger les notifications.")
    } finally {
      setNotifLoading(false)
    }
  }

  useEffect(() => {
    if (prof) fetchNotifications()
  }, [prof])

  const markAllNotifRead = async () => {
    try {
      await fetch("/api/prof/notifications", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAllRead: true }),
      })
      setUnreadCount(0)
      setNotifications((prev) => prev.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() })))
    } catch {
      // ignore
    }
  }

  const openNotif = (n: ProfNotif) => {
    if (n.linkUrl) router.push(n.linkUrl)
    setNotifOpen(false)
  }

  const profModules = (prof?.modules ?? "")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean)

  useEffect(() => {
    if (!gradesClassId || !gradesModule) {
      setGradesRows([])
      return
    }
    setGradesLoading(true)
    setGradesError("")
    fetch(
      `/api/prof/grades?classId=${gradesClassId}&moduleName=${encodeURIComponent(gradesModule)}&semester=${gradesSemester}`,
      { credentials: "include" }
    )
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.data) {
          const num = d.data.numGrades ?? 1
          setGradesNumGrades(num)
          setGradesConfigSet(!!d.data.configSet)
          setGradesNumGradesInput(String(num))
          if (Array.isArray(d.data.students)) {
            setGradesRows(
              d.data.students.map((s: { id: number; firstName: string; lastName: string; grades: { gradeIndex: number; value: number }[] }) => ({
                id: s.id,
                firstName: s.firstName,
                lastName: s.lastName,
                grades: s.grades ?? [],
              }))
            )
          } else {
            setGradesRows([])
          }
        } else {
          setGradesRows([])
        }
      })
      .catch(() => setGradesError("Erreur chargement"))
      .finally(() => setGradesLoading(false))
  }, [gradesClassId, gradesModule, gradesSemester])

  const setGradeValue = (studentId: number, gradeIndex: number, value: number | null) => {
    setGradesRows((prev) =>
      prev.map((r) => {
        if (r.id !== studentId) return r
        const grades = r.grades.filter((g) => g.gradeIndex !== gradeIndex)
        if (value != null) grades.push({ gradeIndex, value })
        grades.sort((a, b) => a.gradeIndex - b.gradeIndex)
        return { ...r, grades }
      })
    )
  }

  const getGradeValue = (studentId: number, gradeIndex: number): number | null => {
    const row = gradesRows.find((r) => r.id === studentId)
    const g = row?.grades.find((x) => x.gradeIndex === gradeIndex)
    return g?.value ?? null
  }

  const saveConfigNumGrades = () => {
    if (!gradesClassId || !gradesModule) return
    const num = Math.min(10, Math.max(1, parseInt(gradesNumGradesInput, 10) || 1))
    setGradesConfigSaving(true)
    setGradesError("")
    fetch("/api/prof/grades/config", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ classId: Number(gradesClassId), moduleName: gradesModule, numGrades: num }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setGradesNumGrades(num)
          setGradesConfigSet(true)
          setGradesNumGradesInput(String(num))
          setGradesSuccess("Nombre de notes enregistré.")
          setTimeout(() => setGradesSuccess(""), 3000)
        } else {
          setGradesError(d.error ?? "Erreur")
        }
      })
      .catch(() => setGradesError("Erreur réseau"))
      .finally(() => setGradesConfigSaving(false))
  }

  const saveGrades = () => {
    if (!gradesClassId || !gradesModule) return
    setGradesSaving(true)
    setGradesError("")
    setGradesSuccess("")
    const payload = {
      classId: Number(gradesClassId),
      moduleName: gradesModule,
      semester: gradesSemester,
      grades: gradesRows.map((r) => ({
        studentId: r.id,
        grades: r.grades.map((g) => ({ gradeIndex: g.gradeIndex, value: g.value })),
      })),
    }
    fetch("/api/prof/grades", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setGradesSuccess("Notes enregistrées.")
          setTimeout(() => setGradesSuccess(""), 3000)
        } else {
          setGradesError(d.error ?? "Erreur")
        }
      })
      .catch(() => setGradesError("Erreur réseau"))
      .finally(() => setGradesSaving(false))
  }

  useEffect(() => {
    const d = absenceDialogRef.current
    if (!d) return
    if (absenceDialogOpen) d.showModal()
    else d.close()
  }, [absenceDialogOpen])

  const fetchAbsencesForDate = (slot: Slot, date: string) => {
    setAbsenceLoading(true)
    fetch(`/api/prof/classes/${slot.classe.id}/schedule/${slot.id}/absences?date=${date}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.data?.absentStudentIds)) setAbsentStudentIds(d.data.absentStudentIds)
        else setAbsentStudentIds([])
      })
      .catch(() => setAbsentStudentIds([]))
      .finally(() => setAbsenceLoading(false))
  }

  const openAbsenceDialog = (slot: Slot) => {
    setAbsenceSlot(slot)
    setAbsenceDate(new Date().toISOString().slice(0, 10))
    setAbsenceDialogOpen(true)
    fetchAbsencesForDate(slot, new Date().toISOString().slice(0, 10))
  }

  const toggleAbsence = (slot: Slot, studentId: number) => {
    const isAbsent = absentStudentIds.includes(studentId)
    setAbsenceSavingId(studentId)
    fetch(`/api/prof/classes/${slot.classe.id}/schedule/${slot.id}/absences`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ date: absenceDate, studentId, absent: !isAbsent }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.data?.absentStudentIds)) setAbsentStudentIds(d.data.absentStudentIds)
      })
      .finally(() => setAbsenceSavingId(null))
  }

  const submitStudentReport = async () => {
    setReportFeedback(null)
    const body = reportBody.trim()
    if (body.length < 3) {
      setReportFeedback({ ok: false, text: "Saisissez un compte rendu (quelques phrases minimum)." })
      return
    }
    if (reportClassId === "") {
      setReportFeedback({ ok: false, text: "Choisissez une classe." })
      return
    }
    const cid = Number(reportClassId)
    if (!reportWholeClass) {
      const sid = reportStudentId === "" ? NaN : Number(reportStudentId)
      if (!Number.isFinite(sid) || sid < 1) {
        setReportFeedback({ ok: false, text: "Choisissez un élève, ou cochez « toute la classe »." })
        return
      }
    }
    setReportSubmitting(true)
    try {
      const payload: Record<string, unknown> = {
        body,
        summaryLine: reportSummary.trim() || undefined,
        wholeClass: reportWholeClass,
        classId: cid,
      }
      if (!reportWholeClass) {
        payload.studentId = Number(reportStudentId)
      }
      const res = await fetch("/api/prof/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      })
      const d = await res.json().catch(() => ({}))
      if (!res.ok) {
        setReportFeedback({ ok: false, text: d?.error || "Envoi impossible." })
        return
      }
      const em = d?.data?.emails
      const parts = [
        "Rapport enregistré.",
        em?.school ? ` École : ${em.school}.` : "",
        reportWholeClass
          ? em?.parents != null
            ? ` Parents : ${em.parents}${typeof em.parentsNotified === "number" ? ` (${em.parentsNotified} compte(s))` : ""}.`
            : ""
          : em?.parent
            ? ` Parent : ${em.parent}.`
            : "",
      ]
      setReportFeedback({ ok: true, text: parts.join("") })
      setReportBody("")
      setReportSummary("")
    } catch {
      setReportFeedback({ ok: false, text: "Erreur réseau." })
    } finally {
      setReportSubmitting(false)
    }
  }

  const submitParentReclamationEmail = async () => {
    setPmFeedback(null)
    const sid = pmStudentId === "" ? NaN : Number(pmStudentId)
    if (!Number.isFinite(sid) || sid < 1) {
      setPmFeedback({ ok: false, text: "Choisissez un élève." })
      return
    }
    const selected = (classes.find((c) => c.id === pmClassId)?.students ?? []).find((s) => s.id === sid)
    if (!selected?.registrationNumber?.trim()) {
      setPmFeedback({ ok: false, text: "Immatriculation manquante pour cet élève." })
      return
    }
    const sub = pmSubject.trim()
    const msg = pmBody.trim()
    if (sub.length < 1) {
      setPmFeedback({ ok: false, text: "Objet requis." })
      return
    }
    if (msg.length < 2) {
      setPmFeedback({ ok: false, text: "Message requis." })
      return
    }
    setPmSending(true)
    try {
      const res = await fetch("/api/prof/parent-reclamation-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ registrationNumber: selected.registrationNumber.trim(), subject: sub, message: msg }),
      })
      const d = await res.json().catch(() => ({}))
      if (!res.ok) {
        setPmFeedback({ ok: false, text: d?.error || "Envoi impossible." })
        return
      }
      setPmFeedback({ ok: true, text: `E-mail parent : ${d?.data?.email ?? "ok"}.` })
      setPmSubject("")
      setPmBody("")
    } catch {
      setPmFeedback({ ok: false, text: "Erreur réseau." })
    } finally {
      setPmSending(false)
    }
  }

  const handleLogout = () => {
    fetch("/api/prof/auth/logout", { method: "POST", credentials: "include" }).then(() =>
      router.replace("/prof/login")
    )
  }

  if (loading || !prof) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-slate-50 via-amber-50/20 to-slate-50">
        <Loader2 className="w-10 h-10 animate-spin text-amber-500" />
        <p className="mt-4 text-slate-500">Chargement…</p>
      </div>
    )
  }

  const displayName = [prof.firstName, prof.lastName].filter(Boolean).join(" ") || prof.email

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-amber-50/20 to-slate-50">
      <style dangerouslySetInnerHTML={{ __html: ".prof-absence-dialog::backdrop { background: rgba(0,0,0,0.5); } .prof-absence-dialog { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); margin: 0; }" }} />
      <header className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm border-b border-slate-200/80 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-100">
              <GraduationCap className="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <h1 className="portal-title">Espace professeur</h1>
              <p className="portal-title-sub">{displayName}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild variant="outline" size="sm" className="gap-1 hidden sm:inline-flex">
              <Link href="/prof/orientation"><Compass className="w-4 h-4" />Orientation</Link>
            </Button>
            <DropdownMenu open={notifOpen} onOpenChange={(open) => { setNotifOpen(open); if (open) fetchNotifications() }}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative rounded-lg">
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 flex items-center justify-center text-[10px] font-bold text-white bg-red-500 rounded-full">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                sideOffset={8}
                className="w-[min(calc(100vw-1.5rem),20rem)] max-h-[min(70vh,24rem)] overflow-hidden border-slate-200 bg-white p-0 shadow-xl"
              >
                <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2.5">
                  <span className="font-medium text-slate-900">Notifications</span>
                  {unreadCount > 0 && (
                    <button type="button" onClick={markAllNotifRead} className="text-xs text-amber-600 hover:underline">
                      Tout marquer lu
                    </button>
                  )}
                </div>
                {notifLoading ? (
                  <div className="px-3 py-6 text-center text-sm text-slate-500">Chargement…</div>
                ) : notifError ? (
                  <div className="px-3 py-6 text-center text-sm text-amber-600">{notifError}</div>
                ) : notifications.length === 0 ? (
                  <div className="px-3 py-6 text-center text-sm text-slate-500">Aucune notification</div>
                ) : (
                  <div className="max-h-[min(60vh,20rem)] overflow-y-auto bg-white py-1">
                    {notifications.slice(0, 15).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => openNotif(n)}
                        className={`w-full text-left px-3 py-2.5 text-sm hover:bg-slate-50 border-b border-slate-100 last:border-0 ${!n.readAt ? "bg-amber-50/50" : ""}`}
                      >
                        <p className="font-medium text-slate-900 truncate">{n.title}</p>
                        {n.message && <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{n.message}</p>}
                      </button>
                    ))}
                  </div>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
            <Button variant="outline" size="sm" onClick={handleLogout} className="rounded-lg">
              <LogOut className="w-4 h-4 mr-1.5" />
              Déconnexion
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-6 space-y-6">
        <section>
          <h2 className="text-lg font-semibold text-slate-900 mb-3 flex items-center gap-2">
            <Users className="w-5 h-5 text-amber-600" />
            Mes classes (groupes)
          </h2>
          {classes.length === 0 ? (
            <Card className="rounded-xl border-slate-200/80">
              <CardContent className="py-6 text-center text-slate-500">
                Aucune classe assignée. Les créneaux ajoutés dans l&apos;emploi du temps (page Classes, admin) avec vous comme professeur apparaîtront ici.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {classes.map((c) => (
                <Card key={c.id} className="rounded-xl border-slate-200/80 shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <span className="p-1.5 rounded-lg bg-amber-100 text-amber-700 font-semibold">{c.name}</span>
                      {c.annee && <span className="text-sm font-normal text-slate-500">{c.annee}</span>}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-slate-600 mb-2">Étudiants ({c.students.length})</p>
                    {c.students.length === 0 ? (
                      <p className="text-sm text-slate-500">Aucun étudiant dans cette classe.</p>
                    ) : (
                      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-700">
                        {c.students.map((s) => (
                          <li key={s.id}>
                            {s.firstName} {s.lastName}
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900 mb-3 flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-amber-600" />
            Notes des étudiants (modules que j&apos;enseigne)
          </h2>
          <Card className="rounded-xl border-slate-200/80 shadow-sm">
            <CardContent className="pt-4 space-y-4">
              <div className="flex flex-wrap gap-4 items-end">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Classe</label>
                  <select
                    value={gradesClassId}
                    onChange={(e) => setGradesClassId(e.target.value === "" ? "" : Number(e.target.value))}
                    className="h-9 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm min-w-[140px]"
                  >
                    <option value="">Choisir une classe</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Module</label>
                  <select
                    value={gradesModule}
                    onChange={(e) => setGradesModule(e.target.value)}
                    className="h-9 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm min-w-[160px]"
                  >
                    <option value="">Choisir un module</option>
                    {profModules.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Semestre</label>
                  <select
                    value={gradesSemester}
                    onChange={(e) => setGradesSemester(Number(e.target.value) as 1 | 2)}
                    className="h-9 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm min-w-[120px]"
                  >
                    <option value={1}>Semestre 1</option>
                    <option value={2}>Semestre 2</option>
                  </select>
                </div>
              </div>
              {profModules.length === 0 && (
                <p className="text-sm text-slate-500">
                  Aucun module renseigné. Demandez à l&apos;administration d&apos;ajouter vos modules dans Gestion du personnel.
                </p>
              )}
              {gradesError && <p className="text-sm text-red-600">{gradesError}</p>}
              {gradesSuccess && <p className="text-sm text-blue-600">{gradesSuccess}</p>}
              {gradesLoading && <p className="text-sm text-slate-500">Chargement…</p>}
              {!gradesLoading && gradesClassId && gradesModule && !gradesConfigSet && gradesRows.length >= 0 && profModules.length > 0 && (
                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Nombre de notes pour ce module (ex. DS1, DS2, Examen)</label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={gradesNumGradesInput}
                      onChange={(e) => setGradesNumGradesInput(e.target.value)}
                      className="w-20 h-9 rounded-lg border border-slate-200 px-2 text-sm"
                    />
                  </div>
                  <Button type="button" onClick={saveConfigNumGrades} disabled={gradesConfigSaving} className="gap-2">
                    {gradesConfigSaving ? "Enregistrement…" : "Définir et continuer"}
                  </Button>
                </div>
              )}
              {!gradesLoading && gradesConfigSet && gradesRows.length > 0 && (
                <>
                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-slate-100/80 border-b border-slate-200">
                          <th className="text-left p-2 font-medium text-slate-700">Étudiant</th>
                          {Array.from({ length: gradesNumGrades }, (_, i) => (
                            <th key={i} className="text-left p-2 font-medium text-slate-700 w-24">Note {i + 1} / 20</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {gradesRows.map((r) => (
                          <tr key={r.id} className="border-b border-slate-100 last:border-0">
                            <td className="p-2">{r.firstName} {r.lastName}</td>
                            {Array.from({ length: gradesNumGrades }, (_, i) => {
                              const gradeIndex = i + 1
                              const val = getGradeValue(r.id, gradeIndex)
                              return (
                                <td key={i} className="p-2">
                                  <input
                                    type="number"
                                    min={0}
                                    max={20}
                                    step={0.25}
                                    value={val ?? ""}
                                    onChange={(e) => {
                                      const v = e.target.value === "" ? null : parseFloat(e.target.value)
                                      setGradeValue(r.id, gradeIndex, v ?? null)
                                    }}
                                    className="w-16 h-8 rounded border border-slate-200 px-2 text-sm"
                                  />
                                </td>
                              )
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <Button type="button" onClick={saveGrades} disabled={gradesSaving} className="gap-2">
                    <Save className="w-4 h-4" />
                    {gradesSaving ? "Enregistrement…" : "Enregistrer les notes"}
                  </Button>
                </>
              )}
              {!gradesLoading && gradesClassId && gradesModule && gradesConfigSet && gradesRows.length === 0 && profModules.length > 0 && (
                <p className="text-sm text-slate-500">Aucun étudiant dans cette classe ou vous n&apos;avez pas de créneau dans cette classe.</p>
              )}
              {!gradesLoading && gradesClassId && gradesModule && gradesRows.length === 0 && !gradesConfigSet && profModules.length > 0 && (
                <p className="text-sm text-slate-500">Définissez le nombre de notes ci-dessus puis enregistrez pour afficher la grille.</p>
              )}
            </CardContent>
          </Card>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900 mb-3 flex items-center gap-2">
            <FileText className="w-5 h-5 text-amber-600" />
            Rapport / compte rendu élève
          </h2>
          <Card className="rounded-xl border-slate-200/80 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base">Envoi à l&apos;administration et aux parents</CardTitle>
              <p className="text-sm text-slate-600 font-normal">
                Uniquement pour vos classes (créneaux où vous êtes assigné). Vous pouvez cibler un élève ou envoyer le
                même compte rendu à tous les parents d&apos;une classe. E-mails : Gmail (SMTP) en priorité, sinon Resend.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {reportFeedback && (
                <div
                  className={`text-sm rounded-lg border px-3 py-2 ${
                    reportFeedback.ok
                      ? "bg-green-50 border-green-200 text-green-800"
                      : "bg-red-50 border-red-200 text-red-700"
                  }`}
                >
                  {reportFeedback.text}
                </div>
              )}
              <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50/80 p-3">
                <Checkbox
                  id="report-whole-class"
                  checked={reportWholeClass}
                  onCheckedChange={(v) => {
                    const on = v === true
                    setReportWholeClass(on)
                    if (on) setReportStudentId("")
                  }}
                />
                <label htmlFor="report-whole-class" className="text-sm text-slate-700 cursor-pointer leading-snug">
                  Envoyer à <strong>toute la classe</strong> (tous les parents avec un compte parent lié à un élève de
                  ce groupe)
                </label>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label>Classe</Label>
                  <select
                    className="mt-1 flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                    value={reportClassId === "" ? "" : String(reportClassId)}
                    onChange={(e) => {
                      const v = e.target.value
                      setReportClassId(v === "" ? "" : parseInt(v, 10))
                      setReportStudentId("")
                    }}
                  >
                    <option value="">— Choisir —</option>
                    {classes.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Élève {!reportWholeClass && "(requis)"}</Label>
                  <select
                    className="mt-1 flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm disabled:opacity-50"
                    value={reportStudentId === "" ? "" : String(reportStudentId)}
                    onChange={(e) => {
                      const v = e.target.value
                      setReportStudentId(v === "" ? "" : parseInt(v, 10))
                    }}
                    disabled={reportClassId === "" || reportWholeClass}
                  >
                    <option value="">{reportWholeClass ? "— Toute la classe —" : "— Choisir —"}</option>
                    {!reportWholeClass &&
                      (classes.find((c) => c.id === reportClassId)?.students ?? []).map((s) => (
                        <option key={s.id} value={String(s.id)}>
                          {s.firstName} {s.lastName}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
              <div>
                <Label htmlFor="report-summary">Titre court (optionnel)</Label>
                <Input
                  id="report-summary"
                  value={reportSummary}
                  onChange={(e) => setReportSummary(e.target.value)}
                  placeholder="Ex. Suivi comportement, résultats…"
                  className="mt-1"
                  maxLength={400}
                />
              </div>
              <div>
                <Label htmlFor="report-body">Compte rendu</Label>
                <textarea
                  id="report-body"
                  value={reportBody}
                  onChange={(e) => setReportBody(e.target.value)}
                  rows={6}
                  className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                  placeholder="Texte visible par l&apos;administration et envoyé aux parents…"
                />
              </div>
              <Button type="button" onClick={() => void submitStudentReport()} disabled={reportSubmitting || classes.length === 0}>
                {reportSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span className="ml-2">Envoyer le rapport</span>
              </Button>
            </CardContent>
          </Card>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900 mb-3 flex items-center gap-2">
            <Mail className="w-5 h-5 text-amber-600" />
            Réclamation / message au parent (e-mail)
          </h2>
          <Card className="rounded-xl border-slate-200/80 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base">Envoi direct à l&apos;e-mail du compte parent</CardTitle>
              <p className="text-sm text-slate-600 font-normal">
                Le parent doit être lié à l&apos;élève. L&apos;envoi utilise Gmail (compte d&apos;application) si
                configuré sur le serveur, sinon Resend.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {pmFeedback && (
                <div
                  className={`text-sm rounded-lg border px-3 py-2 ${
                    pmFeedback.ok ? "bg-green-50 border-green-200 text-green-800" : "bg-red-50 border-red-200 text-red-700"
                  }`}
                >
                  {pmFeedback.text}
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label>Classe</Label>
                  <select
                    className="mt-1 flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                    value={pmClassId === "" ? "" : String(pmClassId)}
                    onChange={(e) => {
                      const v = e.target.value
                      setPmClassId(v === "" ? "" : parseInt(v, 10))
                      setPmStudentId("")
                    }}
                  >
                    <option value="">— Choisir —</option>
                    {classes.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Élève</Label>
                  <select
                    className="mt-1 flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm disabled:opacity-50"
                    value={pmStudentId === "" ? "" : String(pmStudentId)}
                    onChange={(e) => {
                      const v = e.target.value
                      setPmStudentId(v === "" ? "" : parseInt(v, 10))
                    }}
                    disabled={pmClassId === ""}
                  >
                    <option value="">— Choisir —</option>
                    {(classes.find((c) => c.id === pmClassId)?.students ?? []).map((s) => (
                      <option key={s.id} value={String(s.id)}>
                        {s.registrationNumber ? `[${s.registrationNumber}] ` : ""}{s.firstName} {s.lastName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <Label htmlFor="pm-subject">Objet</Label>
                <Input id="pm-subject" value={pmSubject} onChange={(e) => setPmSubject(e.target.value)} className="mt-1" maxLength={300} />
              </div>
              <div>
                <Label htmlFor="pm-body">Message</Label>
                <textarea
                  id="pm-body"
                  value={pmBody}
                  onChange={(e) => setPmBody(e.target.value)}
                  rows={5}
                  className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <Button type="button" onClick={() => void submitParentReclamationEmail()} disabled={pmSending || classes.length === 0}>
                {pmSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                <span className="ml-2">Envoyer au parent</span>
              </Button>
            </CardContent>
          </Card>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900 mb-3 flex items-center gap-2">
            <UserX className="w-5 h-5 text-amber-600" />
            Gestion des absences
          </h2>
          {schedule.length === 0 ? (
            <Card className="rounded-xl border-slate-200/80">
              <CardContent className="py-6 text-center text-slate-500 text-sm">
                Aucun créneau. Les créneaux où vous êtes assigné apparaissent dans l&apos;emploi du temps ci-dessous.
              </CardContent>
            </Card>
          ) : (
            <Card className="rounded-xl border-slate-200/80 shadow-sm">
              <CardContent className="pt-4">
                <p className="text-sm text-slate-600 mb-3">Choisissez un créneau pour marquer les absences du jour (ou d&apos;une date).</p>
                <ul className="space-y-2">
                  {schedule.map((slot) => (
                    <li key={slot.id} className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-medium text-slate-800">
                        {slot.subject} · {slot.classe.name} — {DAYS[slot.dayOfWeek]} {slot.startTime}–{slot.endTime}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-lg"
                        onClick={() => openAbsenceDialog(slot)}
                      >
                        Gérer les absences
                      </Button>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900 mb-3 flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-amber-600" />
            Mon emploi du temps
          </h2>
          <Card className="rounded-xl border-slate-200/80 shadow-sm overflow-hidden">
            <CardContent className="p-0">
              {schedule.length === 0 ? (
                <div className="py-8 text-center text-slate-500 text-sm">
                  Aucun créneau. Les séances où vous êtes assigné (page Classes, admin) s&apos;affichent ici.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-100/80">
                        <th className="w-16 border-b border-r border-slate-200 p-2 text-left font-medium text-slate-600">Heure</th>
                        {DAYS.map((d) => (
                          <th key={d} className="border-b border-slate-200 p-2 text-center font-medium text-slate-600 min-w-[4rem]">{d}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {TIME_OPTIONS.map((timeLabel, rowIndex) => (
                        <tr key={timeLabel} className="border-b border-slate-100 last:border-b-0">
                          <td className="border-r border-slate-200 p-1.5 text-slate-500 font-medium w-16">{timeLabel}</td>
                          {DAYS.map((_d, dayIndex) =>
                            (() => {
                              const slot = schedule.find(
                                (s) =>
                                  s.dayOfWeek === dayIndex &&
                                  rowIndex >= timeToRow(s.startTime) &&
                                  rowIndex < timeToRow(s.endTime)
                              )
                              const isStart = slot && rowIndex === timeToRow(slot.startTime)
                              if (slot && !isStart) return null
                              if (slot && isStart) {
                                const rowSpan = timeToRow(slot.endTime) - timeToRow(slot.startTime)
                                return (
                                  <td
                                    key={dayIndex}
                                    rowSpan={rowSpan}
                                    className="border-r border-slate-200 p-0 align-top last:border-r-0"
                                  >
                                    <div className="flex h-full min-h-[2.5rem] flex-col rounded bg-amber-500/90 p-2 text-white shadow-sm">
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
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </section>

        <dialog
          ref={absenceDialogRef}
          onCancel={() => setAbsenceDialogOpen(false)}
          className="prof-absence-dialog w-[min(400px,calc(100vw-2rem))] max-h-[85vh] overflow-y-auto rounded-lg border border-slate-200 bg-white p-6 shadow-xl"
        >
          <div className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold text-slate-900">Gestion des absences</h2>
            {absenceSlot && (
              <p className="text-sm text-slate-600">
                {absenceSlot.subject} · {absenceSlot.classe.name} — {DAYS[absenceSlot.dayOfWeek]} {absenceSlot.startTime}–{absenceSlot.endTime}
              </p>
            )}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
              <input
                type="date"
                value={absenceDate}
                onChange={(e) => {
                  const d = e.target.value
                  setAbsenceDate(d)
                  if (absenceSlot) fetchAbsencesForDate(absenceSlot, d)
                }}
                className="h-9 rounded-lg border border-slate-200 px-3 text-sm"
              />
            </div>
            {absenceLoading ? (
              <div className="py-4 flex items-center justify-center gap-2 text-slate-500 text-sm">
                <Loader2 className="w-4 h-4 animate-spin" />
                Chargement…
              </div>
            ) : absenceSlot ? (
              (() => {
                const students = classes.find((c) => c.id === absenceSlot.classe.id)?.students ?? []
                if (students.length === 0) {
                  return <p className="text-sm text-slate-500 py-2">Aucun étudiant dans cette classe.</p>
                }
                return (
                  <ul className="space-y-1.5 max-h-60 overflow-y-auto">
                    {students.map((s) => {
                      const isAbsent = absentStudentIds.includes(s.id)
                      const saving = absenceSavingId === s.id
                      return (
                        <li key={s.id} className="flex items-center justify-between gap-2 py-1.5 border-b border-slate-100 last:border-0">
                          <span className="text-sm text-slate-800">
                            {s.firstName} {s.lastName}
                          </span>
                          <Button
                            type="button"
                            variant={isAbsent ? "default" : "outline"}
                            size="sm"
                            disabled={saving}
                            className="rounded-lg min-w-[100px]"
                            onClick={() => toggleAbsence(absenceSlot, s.id)}
                          >
                            {saving ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : isAbsent ? (
                              "Absent"
                            ) : (
                              "Présent"
                            )}
                          </Button>
                        </li>
                      )
                    })}
                  </ul>
                )
              })()
            ) : null}
            <div className="flex justify-end pt-2">
              <Button type="button" variant="outline" onClick={() => setAbsenceDialogOpen(false)} className="rounded-lg">
                Fermer
              </Button>
            </div>
          </div>
        </dialog>
      </main>
    </div>
  )
}
