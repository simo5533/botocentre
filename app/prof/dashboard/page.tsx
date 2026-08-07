"use client"

import { useState, useEffect, useRef, useMemo, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { CalendarDays, Users, Loader2, ClipboardList, Save, Bell, UserX, Send, FileText, Mail, Sparkles, Clock } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"
import { Checkbox } from "@/frontend/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/frontend/components/ui/dropdown-menu"
import { buildScheduleTimeAxis, timeToRowIndex } from "@/lib/schedule-config"
import { DesktopOnlyTableNotice } from "@/frontend/components/admin-ui"

const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"] as const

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
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] flex-col items-center justify-center">
          <Loader2 className="h-10 w-10 animate-spin text-amber-500" />
          <p className="mt-4 text-slate-500">Chargement…</p>
        </div>
      }
    >
      <ProfDashboardContent />
    </Suspense>
  )
}

function ProfDashboardContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const sectionParam = searchParams.get("section")
  const [prof, setProf] = useState<ProfInfo | null>(null)
  const [classes, setClasses] = useState<ClasseWithStudents[]>([])
  const [schedule, setSchedule] = useState<Slot[]>([])
  const scheduleTimeAxis = useMemo(() => buildScheduleTimeAxis(schedule), [schedule])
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

  type LatenessEntry = { studentId: number; arrivalTime: string; reason: string | null }
  const [latenessDialogOpen, setLatenessDialogOpen] = useState(false)
  const [latenessSlot, setLatenessSlot] = useState<Slot | null>(null)
  const [latenessDate, setLatenessDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [latenessEntries, setLatenessEntries] = useState<LatenessEntry[]>([])
  const [latenessLoading, setLatenessLoading] = useState(false)
  const [latenessSavingId, setLatenessSavingId] = useState<number | null>(null)
  const [latenessDrafts, setLatenessDrafts] = useState<Record<number, { arrivalTime: string; reason: string }>>({})
  const latenessDialogRef = useRef<HTMLDialogElement>(null)

  const [profLateDialogOpen, setProfLateDialogOpen] = useState(false)
  const [profLateSlot, setProfLateSlot] = useState<Slot | null>(null)
  const [profLateDate, setProfLateDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [profLateArrival, setProfLateArrival] = useState("")
  const [profLateReason, setProfLateReason] = useState("")
  const [profLateLoading, setProfLateLoading] = useState(false)
  const [profLateSaving, setProfLateSaving] = useState(false)
  const [profLateHasEntry, setProfLateHasEntry] = useState(false)
  const profLateDialogRef = useRef<HTMLDialogElement>(null)

  const [profLatenessList, setProfLatenessList] = useState<
    { id: number; date: string; arrivalTime: string; reason: string | null; slot: { subject: string; startTime: string; endTime: string; classe: { name: string } } }[]
  >([])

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

  useEffect(() => {
    if (!prof || !sectionParam || sectionParam === "overview") return
    const el = document.getElementById(`prof-section-${sectionParam}`)
    if (!el) return
    const t = window.setTimeout(() => {
      el.scrollIntoView({ behavior: "smooth", block: "start" })
    }, 80)
    return () => window.clearTimeout(t)
  }, [prof, sectionParam, loading])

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

  useEffect(() => {
    const d = latenessDialogRef.current
    if (!d) return
    if (latenessDialogOpen) d.showModal()
    else d.close()
  }, [latenessDialogOpen])

  useEffect(() => {
    const d = profLateDialogRef.current
    if (!d) return
    if (profLateDialogOpen) d.showModal()
    else d.close()
  }, [profLateDialogOpen])

  useEffect(() => {
    if (!prof) return
    fetchProfLatenessList()
  }, [prof])

  const fetchProfLatenessList = () => {
    fetch("/api/prof/prof-lateness", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.data?.entries)) setProfLatenessList(d.data.entries)
      })
      .catch(() => setProfLatenessList([]))
  }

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

  const fetchLatenessForDate = (slot: Slot, date: string) => {
    setLatenessLoading(true)
    fetch(`/api/prof/classes/${slot.classe.id}/schedule/${slot.id}/lateness?date=${date}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.data?.entries)) {
          setLatenessEntries(d.data.entries)
          const drafts: Record<number, { arrivalTime: string; reason: string }> = {}
          for (const e of d.data.entries as LatenessEntry[]) {
            drafts[e.studentId] = { arrivalTime: e.arrivalTime, reason: e.reason ?? "" }
          }
          setLatenessDrafts(drafts)
        } else {
          setLatenessEntries([])
          setLatenessDrafts({})
        }
      })
      .catch(() => {
        setLatenessEntries([])
        setLatenessDrafts({})
      })
      .finally(() => setLatenessLoading(false))
  }

  const openLatenessDialog = (slot: Slot) => {
    setLatenessSlot(slot)
    const today = new Date().toISOString().slice(0, 10)
    setLatenessDate(today)
    setLatenessDialogOpen(true)
    fetchLatenessForDate(slot, today)
  }

  const saveStudentLateness = (slot: Slot, studentId: number, late: boolean) => {
    const draft = latenessDrafts[studentId] ?? { arrivalTime: slot.startTime, reason: "" }
    if (late && !draft.arrivalTime.trim()) return
    setLatenessSavingId(studentId)
    fetch(`/api/prof/classes/${slot.classe.id}/schedule/${slot.id}/lateness`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        date: latenessDate,
        studentId,
        late,
        arrivalTime: late ? draft.arrivalTime : undefined,
        reason: late ? draft.reason : undefined,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.data?.entries)) {
          setLatenessEntries(d.data.entries)
          if (!late) {
            setLatenessDrafts((prev) => {
              const next = { ...prev }
              delete next[studentId]
              return next
            })
          }
        }
      })
      .finally(() => setLatenessSavingId(null))
  }

  const fetchProfLateForDate = (slot: Slot, date: string) => {
    setProfLateLoading(true)
    fetch(`/api/prof/classes/${slot.classe.id}/schedule/${slot.id}/prof-lateness?date=${date}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.data?.entry) {
          setProfLateHasEntry(true)
          setProfLateArrival(d.data.entry.arrivalTime)
          setProfLateReason(d.data.entry.reason ?? "")
        } else {
          setProfLateHasEntry(false)
          setProfLateArrival(slot.startTime)
          setProfLateReason("")
        }
      })
      .catch(() => {
        setProfLateHasEntry(false)
        setProfLateArrival(slot.startTime)
        setProfLateReason("")
      })
      .finally(() => setProfLateLoading(false))
  }

  const openProfLateDialog = (slot: Slot) => {
    setProfLateSlot(slot)
    const today = new Date().toISOString().slice(0, 10)
    setProfLateDate(today)
    setProfLateDialogOpen(true)
    fetchProfLateForDate(slot, today)
  }

  const saveProfLateness = (late: boolean) => {
    if (!profLateSlot) return
    if (late && !profLateArrival.trim()) return
    setProfLateSaving(true)
    fetch(`/api/prof/classes/${profLateSlot.classe.id}/schedule/${profLateSlot.id}/prof-lateness`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        date: profLateDate,
        late,
        arrivalTime: late ? profLateArrival : undefined,
        reason: late ? profLateReason : undefined,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setProfLateHasEntry(!!d.data?.entry)
          fetchProfLatenessList()
          if (!late) {
            setProfLateArrival(profLateSlot.startTime)
            setProfLateReason("")
          }
        }
      })
      .finally(() => setProfLateSaving(false))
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

  if (loading || !prof) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-amber-500" />
        <p className="mt-4 text-slate-500">Chargement…</p>
      </div>
    )
  }

  const displayName = [prof.firstName, prof.lastName].filter(Boolean).join(" ") || prof.email

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: ".prof-absence-dialog::backdrop, .prof-lateness-dialog::backdrop, .prof-prof-late-dialog::backdrop { background: rgba(0,0,0,0.5); } .prof-absence-dialog, .prof-lateness-dialog, .prof-prof-late-dialog { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); margin: 0; }" }} />
      <div className="space-y-8">
        <section id="prof-section-overview" className="scroll-mt-24">
          <Card className="relative overflow-hidden border-blue-200/50">
          <CardContent className="relative flex flex-wrap items-start justify-between gap-4 p-6 md:p-8">
            <div>
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100">
                  <Sparkles className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-600">Tableau de bord</p>
                  <p className="text-xs text-slate-500">Espace professeur</p>
                </div>
              </div>
              <CardTitle className="text-2xl font-bold text-slate-900 md:text-3xl">
                Bienvenue, <span className="text-blue-600">{displayName}</span>
              </CardTitle>
              <CardDescription className="mt-2 max-w-2xl text-base">
                Gérez vos classes, notes, absences et emploi du temps.
              </CardDescription>
            </div>
            <DropdownMenu open={notifOpen} onOpenChange={(open) => { setNotifOpen(open); if (open) fetchNotifications() }}>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" className="relative rounded-lg">
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute right-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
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
                    <button type="button" onClick={markAllNotifRead} className="text-xs text-blue-600 hover:underline">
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
                        className={`w-full border-b border-slate-100 px-3 py-2.5 text-left text-sm last:border-0 hover:bg-slate-50 ${!n.readAt ? "bg-blue-50/50" : ""}`}
                      >
                        <p className="truncate font-medium text-slate-900">{n.title}</p>
                        {n.message && <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{n.message}</p>}
                      </button>
                    ))}
                  </div>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </CardContent>
        </Card>
        </section>

        <section id="prof-section-classes" className="scroll-mt-24">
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
                    <p className="text-sm text-slate-600 mb-2">Élèves ({c.students.length})</p>
                    {c.students.length === 0 ? (
                      <p className="text-sm text-slate-500">Aucun élève dans cette classe.</p>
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

        <section id="prof-section-notes" className="scroll-mt-24">
          <h2 className="text-lg font-semibold text-slate-900 mb-3 flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-amber-600" />
            Notes des élèves (modules que j&apos;enseigne)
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
                  <DesktopOnlyTableNotice label="La saisie des notes" className="mb-3" />
                  <div className="portal-table-scroll">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-slate-100/80 border-b border-slate-200">
                          <th className="admin-table-sticky text-left p-2 font-medium text-slate-700 whitespace-nowrap">
                            Élève
                          </th>
                          {Array.from({ length: gradesNumGrades }, (_, i) => (
                            <th
                              key={i}
                              className="text-left p-2 font-medium text-slate-700 whitespace-nowrap min-w-[5.5rem]"
                            >
                              Note {i + 1} / 20
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {gradesRows.map((r) => (
                          <tr key={r.id} className="border-b border-slate-100 last:border-0">
                            <td className="admin-table-sticky p-2 whitespace-nowrap bg-white">
                              {r.firstName} {r.lastName}
                            </td>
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
                                    aria-label={`Note ${gradeIndex} pour ${r.firstName} ${r.lastName}`}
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
                <p className="text-sm text-slate-500">Aucun élève dans cette classe ou vous n&apos;avez pas de créneau dans cette classe.</p>
              )}
              {!gradesLoading && gradesClassId && gradesModule && gradesRows.length === 0 && !gradesConfigSet && profModules.length > 0 && (
                <p className="text-sm text-slate-500">Définissez le nombre de notes ci-dessus puis enregistrez pour afficher la grille.</p>
              )}
            </CardContent>
          </Card>
        </section>

        <section id="prof-section-rapports" className="scroll-mt-24">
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

        <section id="prof-section-communication" className="scroll-mt-24">
          <h2 className="text-lg font-semibold text-slate-900 mb-3 flex items-center gap-2">
            <Mail className="w-5 h-5 text-amber-600" />
            Communication avec le parent (e-mail)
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

        <section id="prof-section-absences" className="scroll-mt-24">
          <h2 className="text-lg font-semibold text-slate-900 mb-3 flex items-center gap-2">
            <UserX className="w-5 h-5 text-amber-600" />
            Gestion des absences et retards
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
                <p className="text-sm text-slate-600 mb-3">
                  Choisissez un créneau pour marquer les absences, les retards élèves (heure + motif) ou signaler votre propre retard entre séances.
                </p>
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
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-lg border-amber-200 text-amber-800 hover:bg-amber-50"
                        onClick={() => openLatenessDialog(slot)}
                      >
                        <Clock className="w-3.5 h-3.5 mr-1" />
                        Retards élèves
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-lg border-orange-200 text-orange-800 hover:bg-orange-50"
                        onClick={() => openProfLateDialog(slot)}
                      >
                        Mon retard
                      </Button>
                    </li>
                  ))}
                </ul>
                {profLatenessList.length > 0 && (
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">Mes retards entre séances</p>
                    <ul className="space-y-1.5 max-h-40 overflow-y-auto">
                      {profLatenessList.map((e) => (
                        <li key={e.id} className="text-sm text-slate-700 flex flex-wrap gap-x-2">
                          <span className="font-medium">{e.date}</span>
                          <span>{e.slot.subject} · {e.slot.classe.name}</span>
                          <span className="text-amber-700">Arrivée {e.arrivalTime} (prévu {e.slot.startTime})</span>
                          {e.reason && <span className="text-slate-500">— {e.reason}</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </section>

        <section id="prof-section-schedule" className="scroll-mt-24">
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
                <div className="portal-table-scroll">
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
                      {scheduleTimeAxis.map((timeLabel, rowIndex) => (
                        <tr key={timeLabel} className="border-b border-slate-100 last:border-b-0">
                          <td className="border-r border-slate-200 p-1.5 text-slate-500 font-medium w-16">{timeLabel}</td>
                          {DAYS.map((_d, dayIndex) =>
                            (() => {
                              const slot = schedule.find(
                                (s) =>
                                  s.dayOfWeek === dayIndex &&
                                  rowIndex >= timeToRowIndex(s.startTime, scheduleTimeAxis) &&
                                  rowIndex < timeToRowIndex(s.endTime, scheduleTimeAxis)
                              )
                              const isStart = slot && rowIndex === timeToRowIndex(slot.startTime, scheduleTimeAxis)
                              if (slot && !isStart) return null
                              if (slot && isStart) {
                                const rowSpan = Math.max(
                                  1,
                                  timeToRowIndex(slot.endTime, scheduleTimeAxis) -
                                    timeToRowIndex(slot.startTime, scheduleTimeAxis)
                                )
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
                  return <p className="text-sm text-slate-500 py-2">Aucun élève dans cette classe.</p>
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

        <dialog
          ref={latenessDialogRef}
          onCancel={() => setLatenessDialogOpen(false)}
          className="prof-lateness-dialog w-[min(480px,calc(100vw-2rem))] max-h-[85vh] overflow-y-auto rounded-lg border border-slate-200 bg-white p-6 shadow-xl"
        >
          <div className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold text-slate-900">Retards élèves</h2>
            {latenessSlot && (
              <p className="text-sm text-slate-600">
                {latenessSlot.subject} · {latenessSlot.classe.name} — {DAYS[latenessSlot.dayOfWeek]} {latenessSlot.startTime}–{latenessSlot.endTime}
              </p>
            )}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
              <input
                type="date"
                value={latenessDate}
                onChange={(e) => {
                  const d = e.target.value
                  setLatenessDate(d)
                  if (latenessSlot) fetchLatenessForDate(latenessSlot, d)
                }}
                className="h-9 rounded-lg border border-slate-200 px-3 text-sm"
              />
            </div>
            {latenessLoading ? (
              <div className="py-4 flex items-center justify-center gap-2 text-slate-500 text-sm">
                <Loader2 className="w-4 h-4 animate-spin" />
                Chargement…
              </div>
            ) : latenessSlot ? (
              (() => {
                const students = classes.find((c) => c.id === latenessSlot.classe.id)?.students ?? []
                if (students.length === 0) {
                  return <p className="text-sm text-slate-500 py-2">Aucun élève dans cette classe.</p>
                }
                return (
                  <ul className="space-y-3 max-h-72 overflow-y-auto">
                    {students.map((s) => {
                      const entry = latenessEntries.find((e) => e.studentId === s.id)
                      const isLate = !!entry
                      const draft = latenessDrafts[s.id] ?? {
                        arrivalTime: entry?.arrivalTime ?? latenessSlot.startTime,
                        reason: entry?.reason ?? "",
                      }
                      const saving = latenessSavingId === s.id
                      return (
                        <li key={s.id} className="py-2 border-b border-slate-100 last:border-0 space-y-2">
                          <span className="text-sm font-medium text-slate-800 block">
                            {s.firstName} {s.lastName}
                          </span>
                          <div className="grid gap-2 sm:grid-cols-2">
                            <div>
                              <Label className="text-xs text-slate-500">Heure d&apos;arrivée</Label>
                              <Input
                                type="time"
                                value={draft.arrivalTime}
                                disabled={isLate}
                                onChange={(e) =>
                                  setLatenessDrafts((prev) => ({
                                    ...prev,
                                    [s.id]: { ...draft, arrivalTime: e.target.value },
                                  }))
                                }
                                className="mt-0.5 h-8 text-sm"
                              />
                            </div>
                            <div>
                              <Label className="text-xs text-slate-500">Motif</Label>
                              <Input
                                value={draft.reason}
                                disabled={isLate}
                                onChange={(e) =>
                                  setLatenessDrafts((prev) => ({
                                    ...prev,
                                    [s.id]: { ...draft, reason: e.target.value },
                                  }))
                                }
                                placeholder="Optionnel"
                                className="mt-0.5 h-8 text-sm"
                              />
                            </div>
                          </div>
                          <div className="flex gap-2">
                            {!isLate ? (
                              <Button
                                type="button"
                                size="sm"
                                disabled={saving || !draft.arrivalTime}
                                className="rounded-lg"
                                onClick={() => saveStudentLateness(latenessSlot, s.id, true)}
                              >
                                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Enregistrer retard"}
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={saving}
                                className="rounded-lg"
                                onClick={() => saveStudentLateness(latenessSlot, s.id, false)}
                              >
                                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Retirer le retard"}
                              </Button>
                            )}
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )
              })()
            ) : null}
            <div className="flex justify-end pt-2">
              <Button type="button" variant="outline" onClick={() => setLatenessDialogOpen(false)} className="rounded-lg">
                Fermer
              </Button>
            </div>
          </div>
        </dialog>

        <dialog
          ref={profLateDialogRef}
          onCancel={() => setProfLateDialogOpen(false)}
          className="prof-prof-late-dialog w-[min(400px,calc(100vw-2rem))] max-h-[85vh] overflow-y-auto rounded-lg border border-slate-200 bg-white p-6 shadow-xl"
        >
          <div className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold text-slate-900">Mon retard entre séances</h2>
            {profLateSlot && (
              <p className="text-sm text-slate-600">
                {profLateSlot.subject} · {profLateSlot.classe.name} — cours prévu à {profLateSlot.startTime}
              </p>
            )}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
              <input
                type="date"
                value={profLateDate}
                onChange={(e) => {
                  const d = e.target.value
                  setProfLateDate(d)
                  if (profLateSlot) fetchProfLateForDate(profLateSlot, d)
                }}
                className="h-9 rounded-lg border border-slate-200 px-3 text-sm"
              />
            </div>
            {profLateLoading ? (
              <div className="py-4 flex items-center justify-center gap-2 text-slate-500 text-sm">
                <Loader2 className="w-4 h-4 animate-spin" />
                Chargement…
              </div>
            ) : (
              <>
                <div>
                  <Label htmlFor="prof-late-time">Heure d&apos;arrivée</Label>
                  <Input
                    id="prof-late-time"
                    type="time"
                    value={profLateArrival}
                    onChange={(e) => setProfLateArrival(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="prof-late-reason">Motif du retard</Label>
                  <Input
                    id="prof-late-reason"
                    value={profLateReason}
                    onChange={(e) => setProfLateReason(e.target.value)}
                    placeholder="Ex. réunion, circulation…"
                    className="mt-1"
                  />
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    type="button"
                    onClick={() => saveProfLateness(true)}
                    disabled={profLateSaving || !profLateArrival}
                    className="rounded-lg"
                  >
                    {profLateSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Enregistrer le retard"}
                  </Button>
                  {profLateHasEntry && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => saveProfLateness(false)}
                      disabled={profLateSaving}
                      className="rounded-lg"
                    >
                      Retirer
                    </Button>
                  )}
                </div>
              </>
            )}
            <div className="flex justify-end pt-2">
              <Button type="button" variant="outline" onClick={() => setProfLateDialogOpen(false)} className="rounded-lg">
                Fermer
              </Button>
            </div>
          </div>
        </dialog>
      </div>
    </>
  )
}
