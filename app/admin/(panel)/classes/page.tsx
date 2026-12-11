/**
 * Admin Classes Page
 * Créer des classes (nom auto selon le niveau, ex. 1ère année collège 1, 2…), gérer les effectifs
 */

"use client"

import { useState, useEffect, useRef, useMemo } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { GraduationCap, Plus, Users, UserPlus, X, CalendarClock, Trash2, MessageSquare, Send, Building2, UserX, UserCheck, Sparkles, AlertTriangle, Upload, Loader2, FileSpreadsheet, FileText } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Input } from "@/frontend/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/frontend/components/ui/dialog"
import { Label } from "@/frontend/components/ui/label"
import { Badge } from "@/frontend/components/ui/badge"
import { PageHeader, DesktopOnlyTableNotice } from "@/frontend/components/admin-ui"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/frontend/components/ui/select"

import { NIVEAUX, TOUTES_ANNEES, ANNEE_PAR_NIVEAU, type Niveau, getNiveauForAnnee } from "@/lib/school-levels"
import { normalizeProfessorModulesDetail, professorTeachesModuleForAnnee } from "@/lib/professor-modules"
import { SCHEDULE_DISPLAY_TIME_OPTIONS, buildScheduleTimeAxis, timeToRowIndex } from "@/lib/schedule-config"
import { downloadScheduleExcel, downloadSchedulePdf } from "@/lib/schedule-export"

const FILIERES = NIVEAUX
const ANNEES = TOUTES_ANNEES
/** Valeur sentinelle pour les Select (Radix). */
const FILTER_NONE = "__aucun__"

interface Classe {
  id: number
  name: string
  filiere: string | null
  annee: string | null
  capacity: number
  studentCount: number
  subjectId?: number | null
  referenceMonthlyFee?: string | null
}

interface Student {
  id: number
  firstName: string
  lastName: string
  email: string
  filiere?: string
  annee?: string
  classId?: number | null
}

interface ScheduleSlot {
  id: number
  classId: number
  dayOfWeek: number
  startTime: string
  endTime: string
  subject: string
  room: string | null
  professorId?: number | null
  professor?: { id: number; firstName: string | null; lastName: string | null; email?: string | null } | null
  professorDisplayName?: string
}

const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"] as const
/** Options du formulaire d’ajout de créneau (grille complète) */
const FORM_TIME_OPTIONS = [...SCHEDULE_DISPLAY_TIME_OPTIONS] as string[]

export default function AdminClassesPage() {
  const searchParams = useSearchParams()
  const [classes, setClasses] = useState<Classe[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [createOpen, setCreateOpen] = useState(false)
  const [createFiliere, setCreateFiliere] = useState("")
  const [createAnnee, setCreateAnnee] = useState<string>("")
  const [createSubjectId, setCreateSubjectId] = useState("")
  const [centreSubjects, setCentreSubjects] = useState<{ id: number; name: string; active: boolean; teacherIds: number[] }[]>([])
  useEffect(() => { fetch("/api/admin/subjects", { credentials: "include" }).then(r => r.json()).then(d => { if (d.success) setCentreSubjects(d.data.subjects) }).catch(() => {}) }, [])
  const [createCapacity, setCreateCapacity] = useState(30)
  const [isCreating, setIsCreating] = useState(false)
  const [createError, setCreateError] = useState("")
  const [filterNiveau, setFilterNiveau] = useState<Niveau | null>(null)
  const [filterAnnee, setFilterAnnee] = useState<string | null>(null)
  const [addError, setAddError] = useState("")

  const [selectedClass, setSelectedClass] = useState<Classe | null>(null)
  const [classStudents, setClassStudents] = useState<Student[]>([])
  const [availableStudents, setAvailableStudents] = useState<Student[]>([])
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [adding, setAdding] = useState(false)

  const [scheduleSlots, setScheduleSlots] = useState<ScheduleSlot[]>([])
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [scheduleForm, setScheduleForm] = useState<{
    classId: number | null
    dayOfWeek: number
    startTime: string
    endTime: string
    subject: string
    room: string
    professorId: number | null
  }>({ classId: null, dayOfWeek: 0, startTime: "08:30", endTime: "10:30", subject: "", room: "", professorId: null })
  const [scheduleError, setScheduleError] = useState("")
  const [scheduleSaving, setScheduleSaving] = useState(false)
  const [unavailableRooms, setUnavailableRooms] = useState<string[]>([])

  const [rooms, setRooms] = useState<{ id: number; name: string; zone: string | null; capacity: number }[]>([])
  const [professors, setProfessors] = useState<
    {
      id: number
      firstName: string | null
      lastName: string | null
      modules: string | null
      modulesDetail: unknown
      department: string | null
    }[]
  >([])
  const [addRoomOpen, setAddRoomOpen] = useState(false)
  const [addRoomName, setAddRoomName] = useState("")
  const [addRoomZone, setAddRoomZone] = useState("")
  const [addRoomCapacity, setAddRoomCapacity] = useState(30)
  const [addRoomError, setAddRoomError] = useState("")
  const [addRoomSaving, setAddRoomSaving] = useState(false)

  const scheduleFormRef = useRef<HTMLFormElement>(null)
  const pendingClassIdFromUrl = useRef<number | null>(null)
  const scheduleDialogRef = useRef<HTMLDialogElement>(null)
  const createClassDialogRef = useRef<HTMLDialogElement>(null)
  const addRoomDialogRef = useRef<HTMLDialogElement>(null)
  const roomSelectRef = useRef<HTMLDivElement>(null)
  const dialogScrollTopRef = useRef<number>(0)

  const [classMessages, setClassMessages] = useState<{ id: number; text: string; createdAt: string; admin?: { firstName: string | null; lastName: string | null } }[]>([])
  const [messageText, setMessageText] = useState("")
  const [messageError, setMessageError] = useState("")
  const [messageSending, setMessageSending] = useState(false)

  const [absenceDialogOpen, setAbsenceDialogOpen] = useState(false)
  const [absenceSlot, setAbsenceSlot] = useState<ScheduleSlot | null>(null)
  const [absenceDate, setAbsenceDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [absentStudentIds, setAbsentStudentIds] = useState<number[]>([])
  const [absenceLoading, setAbsenceLoading] = useState(false)
  const [absenceSavingId, setAbsenceSavingId] = useState<number | null>(null)
  const absenceDialogRef = useRef<HTMLDialogElement>(null)

  const [generateScheduleLoading, setGenerateScheduleLoading] = useState(false)
  const [generateScheduleError, setGenerateScheduleError] = useState("")
  const [edtImportLoading, setEdtImportLoading] = useState(false)
  const [edtImportMessage, setEdtImportMessage] = useState("")
  const [edtImportError, setEdtImportError] = useState("")
  const edtImportInputRef = useRef<HTMLInputElement>(null)

  const DELETE_ALL_CONFIRM = "TOUTES_LES_CLASSES"
  const [deleteAllOpen, setDeleteAllOpen] = useState(false)
  const [deleteAllPhrase, setDeleteAllPhrase] = useState("")
  const [deleteAllLoading, setDeleteAllLoading] = useState(false)
  const [deleteAllError, setDeleteAllError] = useState("")

  const [deleteOneOpen, setDeleteOneOpen] = useState(false)
  const [deleteOneClass, setDeleteOneClass] = useState<Classe | null>(null)
  const [deleteOneLoading, setDeleteOneLoading] = useState(false)
  const [deleteOneError, setDeleteOneError] = useState("")

  const [referenceFeeDraft, setReferenceFeeDraft] = useState("")
  const [referenceFeeSaving, setReferenceFeeSaving] = useState(false)
  const [referenceFeeError, setReferenceFeeError] = useState("")

  useEffect(() => {
    if (selectedClass) {
      setReferenceFeeDraft(selectedClass.referenceMonthlyFee ?? "")
      setReferenceFeeError("")
    } else {
      setReferenceFeeDraft("")
    }
  }, [selectedClass?.id, selectedClass?.referenceMonthlyFee])

  useEffect(() => {
    const d = absenceDialogRef.current
    if (!d) return
    if (absenceDialogOpen) {
      const id = requestAnimationFrame(() => d.showModal())
      return () => cancelAnimationFrame(id)
    }
    d.close()
  }, [absenceDialogOpen])

  const fetchClasses = async () => {
    try {
      if (!filterNiveau) {
        setClasses([])
        return
      }
      const params = new URLSearchParams({
        filiere: filterNiveau,
      })
      if (filterAnnee) params.set("annee", filterAnnee)
      const res = await fetch(`/api/admin/classes?${params.toString()}`, { credentials: "include" })
      if (res.ok) {
        const data = await res.json()
        setClasses(data.data ?? [])
      }
    } catch {
      setClasses([])
    }
  }

  const fetchRooms = async () => {
    try {
      const res = await fetch("/api/admin/rooms", { credentials: "include" })
      if (res.ok) {
        const data = await res.json()
        setRooms(data.data ?? [])
      }
    } catch {
      setRooms([])
    }
  }

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    fetchClasses()
      .then(() => { if (!cancelled) setIsLoading(false) })
      .catch(() => { if (!cancelled) setIsLoading(false) })
    return () => { cancelled = true }
  }, [filterNiveau, filterAnnee])

  useEffect(() => {
    if (!selectedClass) return
    if (!classes.some((c) => c.id === selectedClass.id)) {
      setSelectedClass(null)
      setClassStudents([])
      setAvailableStudents([])
      setSelectedIds(new Set())
      setScheduleSlots([])
      setClassMessages([])
      setMessageText("")
      setScheduleOpen(false)
    }
  }, [classes, selectedClass])

  useEffect(() => {
    fetchRooms()
  }, [])

  const classIdParam = searchParams.get("classId")

  useEffect(() => {
    if (!classIdParam) return
    const id = parseInt(classIdParam, 10)
    if (isNaN(id)) return
    pendingClassIdFromUrl.current = id

    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch(`/api/admin/classes/${id}`, { credentials: "include" })
        const data = await res.json()
        if (cancelled || !data.success || !data.data) return
        const c = data.data
        if (c.filiere && (NIVEAUX as readonly string[]).includes(c.filiere)) {
          setFilterNiveau(c.filiere as Niveau)
        }
        if (c.annee) setFilterAnnee(c.annee)
      } catch {
        pendingClassIdFromUrl.current = null
      }
    })()

    return () => {
      cancelled = true
    }
  }, [classIdParam])

  useEffect(() => {
    const id = pendingClassIdFromUrl.current
    if (!id) return
    const found = classes.find((c) => c.id === id)
    if (!found) return
    pendingClassIdFromUrl.current = null
    setSelectedClass(found)
    setScheduleOpen(true)
    fetch(`/api/admin/classes/${id}/schedule`, { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.data)) setScheduleSlots(data.data)
      })
      .catch(() => undefined)
  }, [classes, classIdParam])

  useEffect(() => {
    const f = async () => {
      try {
        const res = await fetch("/api/admin/personnel?role=PROFESSEUR", { credentials: "include" })
        const data = await res.json()
        if (data.success && Array.isArray(data.data)) {
          setProfessors(
            data.data.map(
              (p: {
                id: number
                firstName: string | null
                lastName: string | null
                modules: string | null
                modulesDetail?: unknown
                department?: string | null
              }) => ({
                id: p.id,
                firstName: p.firstName,
                lastName: p.lastName,
                modules: p.modules ?? null,
                modulesDetail: p.modulesDetail ?? null,
                department: p.department ?? null,
              })
            )
          )
        } else setProfessors([])
      } catch {
        setProfessors([])
      }
    }
    f()
  }, [])

  const scheduleTimeAxis = useMemo(
    () => buildScheduleTimeAxis(scheduleSlots),
    [scheduleSlots]
  )

  // Matières proposées pour l'emploi du temps : selon le cycle de la classe sélectionnée
  const scheduleHeadcount = useMemo(() => {
    const classId = scheduleForm.classId ?? selectedClass?.id
    const cls = classes.find((c) => c.id === classId) ?? selectedClass
    if (!cls) return 30
    const enrolled = cls.studentCount ?? 0
    return enrolled > 0 ? enrolled : cls.capacity
  }, [scheduleForm.classId, selectedClass, classes])

  const scheduleModulesList = useMemo(() => {
    const set = new Set<string>()
    const annee = selectedClass?.annee ?? null
    professors.forEach((p) => {
      const entries = normalizeProfessorModulesDetail(p.modulesDetail, p.modules, p.department)
      for (const { moduleName, niveaux } of entries) {
        const name = moduleName.trim()
        if (!name) continue
        if (annee) {
          const nv = getNiveauForAnnee(annee)
          if (nv && !niveaux.includes(nv)) continue
        }
        set.add(name)
      }
    })
    return Array.from(set).sort()
  }, [professors, selectedClass?.annee])

  // Professeurs qui enseignent le module sélectionné pour le cycle de la classe
  const professorsForModule = useMemo(() => {
    const group = classes.find(c => c.id === scheduleForm.classId)
    const dedicated = centreSubjects.find(s => s.id === group?.subjectId)
    if (dedicated) return professors.filter(p => dedicated.teacherIds.includes(p.id))
    const subj = scheduleForm.subject.trim()
    if (!subj || !scheduleModulesList.includes(subj)) return professors
    return professors.filter((p) =>
      professorTeachesModuleForAnnee(
        {
          modules: p.modules,
          modulesDetail: p.modulesDetail,
          department: p.department,
        },
        subj,
        selectedClass?.annee ?? null
      )
    )
  }, [professors, scheduleForm.subject, scheduleForm.classId, scheduleModulesList, selectedClass?.annee, classes, centreSubjects])

  useEffect(() => {
    if (scheduleOpen && scheduleForm.dayOfWeek !== undefined) {
      const params = new URLSearchParams({
        dayOfWeek: String(scheduleForm.dayOfWeek),
        startTime: scheduleForm.startTime,
        endTime: scheduleForm.endTime,
      })
      fetch(`/api/admin/classes/schedule/conflicts?${params}`, { credentials: "include" })
        .then((r) => r.json())
        .then((d) => { if (d.success && Array.isArray(d.data?.rooms)) setUnavailableRooms(d.data.rooms) })
        .catch(() => setUnavailableRooms([]))
    } else {
      setUnavailableRooms([])
    }
  }, [scheduleOpen, scheduleForm.dayOfWeek, scheduleForm.startTime, scheduleForm.endTime])

  // Synchroniser <dialog> natifs avec les états d'ouverture (centrés, top layer)
  useEffect(() => {
    const d = scheduleDialogRef.current
    if (!d) return
    if (scheduleOpen) {
      const id = requestAnimationFrame(() => { d.showModal() })
      return () => cancelAnimationFrame(id)
    }
    d.close()
  }, [scheduleOpen])
  useEffect(() => {
    const d = createClassDialogRef.current
    if (!d) return
    if (createOpen) {
      const id = requestAnimationFrame(() => { d.showModal() })
      return () => cancelAnimationFrame(id)
    }
    d.close()
  }, [createOpen])
  useEffect(() => {
    const d = addRoomDialogRef.current
    if (!d) return
    if (addRoomOpen) {
      const id = requestAnimationFrame(() => { d.showModal() })
      return () => cancelAnimationFrame(id)
    }
    d.close()
  }, [addRoomOpen])

  // Bloquer le scroll de la page quand un dialogue est ouvert (évite que le fond bouge / que le dialogue paraisse "lié" au scroll)
  const anyDialogOpen = scheduleOpen || createOpen || addRoomOpen
  useEffect(() => {
    if (!anyDialogOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [anyDialogOpen])

  useEffect(() => {
    if (!selectedClass) {
      setClassStudents([])
      setAvailableStudents([])
      setScheduleSlots([])
      setClassMessages([])
      setSelectedIds(new Set())
      setAddError("")
      return
    }
    setAddError("")
    setLoadingDetail(true)
    const studentsUrl = `/api/admin/classes/${selectedClass.id}/members`
    Promise.all([
      fetch(`/api/admin/classes/${selectedClass.id}`, { credentials: "include" }).then((r) => r.json()),
      fetch(studentsUrl, { credentials: "include" }).then((r) => r.json()),
      fetch(`/api/admin/classes/${selectedClass.id}/schedule`, { credentials: "include" }).then((r) => r.json()),
      fetch(`/api/admin/classes/${selectedClass.id}/messages`, { credentials: "include" }).then((r) => r.json()),
    ])
      .then(([classRes, studentsRes, scheduleRes, messagesRes]) => {
        if (classRes.success && classRes.data?.students) {
          setClassStudents(classRes.data.students)
        }
        if (studentsRes.success && studentsRes.data?.items) {
          setAvailableStudents(studentsRes.data.items)
        }
        if (scheduleRes.success && Array.isArray(scheduleRes.data)) {
          setScheduleSlots(scheduleRes.data)
        } else {
          setScheduleSlots([])
        }
        if (messagesRes.success && Array.isArray(messagesRes.data)) {
          setClassMessages(messagesRes.data)
        } else {
          setClassMessages([])
        }
        setSelectedIds(new Set())
      })
      .finally(() => setLoadingDetail(false))
  }, [selectedClass])

  useEffect(() => {
    const group = classes.find(c => c.id === scheduleForm.classId)
    const subject = centreSubjects.find(s => s.id === group?.subjectId)
    if (subject) setScheduleForm(prev => prev.subject === subject.name ? prev : { ...prev, subject: subject.name })
  }, [scheduleForm.classId, classes, centreSubjects])

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!createFiliere.trim()) return
    setIsCreating(true)
    setCreateError("")
    try {
      const body: { filiere: string; annee?: string; capacity: number; subjectId: number } = {
        subjectId: Number(createSubjectId),
        filiere: createFiliere.trim(),
        capacity: createCapacity,
      }
      if (createAnnee) body.annee = createAnnee
      const res = await fetch("/api/admin/classes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setCreateOpen(false)
        setCreateFiliere("")
        setCreateAnnee("")
        setCreateCapacity(30)
        fetchClasses()
      } else {
        setCreateError(data?.error || "Erreur")
      }
    } finally {
      setIsCreating(false)
    }
  }

  const handleAddStudents = async () => {
    if (!selectedClass || selectedIds.size === 0) return
    const current = classStudents.length
    const space = selectedClass.capacity - current
    if (space <= 0) {
      setAddError("Groupe complet (capacité max atteinte).")
      return
    }
    const toAdd = Array.from(selectedIds).slice(0, space)
    setAdding(true)
    setAddError("")
    try {
      for (const id of toAdd) {
        const res = await fetch(`/api/admin/classes/${selectedClass.id}/members`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ studentId: id }),
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) {
          setAddError(data?.error || "Erreur lors de l'ajout d'un élève.")
          return
        }
      }
      setSelectedIds(new Set())
      const studentsUrl = `/api/admin/classes/${selectedClass.id}/members`
      const [classRes, studentsRes] = await Promise.all([
        fetch(`/api/admin/classes/${selectedClass.id}`, { credentials: "include" }),
        fetch(studentsUrl, { credentials: "include" }),
      ])
      const classData = await classRes.json()
      const studentsData = await studentsRes.json()
      if (classData.success && classData.data?.students) setClassStudents(classData.data.students)
      if (studentsData.success && studentsData.data?.items) setAvailableStudents(studentsData.data.items)
      setSelectedClass((c) => (c ? { ...c, studentCount: c.studentCount + toAdd.length } : null))
      fetchClasses()
    } finally {
      setAdding(false)
    }
  }

  const handleRemoveStudent = async (studentId: number) => {
    if (!selectedClass) return
    const res = await fetch(`/api/admin/classes/${selectedClass.id}/members`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ studentId, remove: true }),
    })
    if (res.ok) {
      setClassStudents((prev) => prev.filter((s) => s.id !== studentId))
      setSelectedClass((c) => (c ? { ...c, studentCount: c.studentCount - 1 } : null))
      fetchClasses()
    }
  }

  const saveReferenceMonthlyFee = async () => {
    if (!selectedClass) return
    setReferenceFeeSaving(true)
    setReferenceFeeError("")
    const raw = referenceFeeDraft.trim().replace(",", ".")
    let body: { referenceMonthlyFee: number | null }
    if (raw === "") {
      body = { referenceMonthlyFee: null }
    } else {
      const n = Number(raw)
      if (!Number.isFinite(n) || n < 0) {
        setReferenceFeeError("Montant invalide")
        setReferenceFeeSaving(false)
        return
      }
      body = { referenceMonthlyFee: n }
    }
    try {
      const res = await fetch(`/api/admin/classes/${selectedClass.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setReferenceFeeError(data?.error || "Enregistrement impossible")
        return
      }
      const feeStr =
        data?.success && data?.data?.referenceMonthlyFee != null
          ? String(data.data.referenceMonthlyFee)
          : raw === ""
            ? null
            : raw
      setSelectedClass((c) => (c ? { ...c, referenceMonthlyFee: feeStr } : null))
      setClasses((prev) =>
        prev.map((c) => (c.id === selectedClass.id ? { ...c, referenceMonthlyFee: feeStr } : c))
      )
    } finally {
      setReferenceFeeSaving(false)
    }
  }

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const fetchSchedule = async () => {
    if (!selectedClass) return
    const res = await fetch(`/api/admin/classes/${selectedClass.id}/schedule`, { credentials: "include" })
    const data = await res.json()
    if (data.success && Array.isArray(data.data)) setScheduleSlots(data.data)
  }

  const handleSubmitSchedule = async (e: React.FormEvent) => {
    e.preventDefault()
    const classId = scheduleForm.classId
    if (!classId || !scheduleForm.subject.trim()) {
      setScheduleError(classId ? "Matière requise." : "Choisissez un groupe.")
      return
    }
    if (scheduleForm.endTime <= scheduleForm.startTime) {
      setScheduleError("L'heure de fin doit être après l'heure de début.")
      return
    }
    setScheduleSaving(true)
    setScheduleError("")
    try {
      const res = await fetch(`/api/admin/classes/${classId}/schedule`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          dayOfWeek: scheduleForm.dayOfWeek,
          startTime: scheduleForm.startTime,
          endTime: scheduleForm.endTime,
          subject: scheduleForm.subject.trim(),
          room: scheduleForm.room.trim() || undefined,
          professorId: scheduleForm.professorId ?? undefined,
        }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setScheduleOpen(false)
        setScheduleForm({ classId: selectedClass?.id ?? null, dayOfWeek: 0, startTime: "08:30", endTime: "10:30", subject: "", room: "", professorId: null })
        if (selectedClass && selectedClass.id === classId) fetchSchedule()
        fetchClasses()
      } else {
        setScheduleError(data?.error || "Erreur")
      }
    } finally {
      setScheduleSaving(false)
    }
  }

  const handleDeleteSlot = async (slotId: number) => {
    if (!selectedClass) return
    const res = await fetch(`/api/admin/classes/${selectedClass.id}/schedule/${slotId}`, {
      method: "DELETE",
      credentials: "include",
    })
    if (res.ok) fetchSchedule()
  }

  const openAbsenceDialog = (slot: ScheduleSlot) => {
    const classId = slot.classId
    if (!classId) return
    setAbsenceSlot(slot)
    setAbsenceDate(new Date().toISOString().slice(0, 10))
    setAbsentStudentIds([])
    setAbsenceDialogOpen(true)
    setAbsenceLoading(true)
    fetch(`/api/admin/classes/${classId}/schedule/${slot.id}/absences?date=${new Date().toISOString().slice(0, 10)}`, { credentials: "include" })
      .then((r) => r.json())
      .then((data) => {
        if (data.success && Array.isArray(data.data?.absentStudentIds)) setAbsentStudentIds(data.data.absentStudentIds)
      })
      .finally(() => setAbsenceLoading(false))
  }

  const fetchAbsencesForDate = (slot: ScheduleSlot, date: string) => {
    setAbsenceLoading(true)
    fetch(`/api/admin/classes/${slot.classId}/schedule/${slot.id}/absences?date=${date}`, { credentials: "include" })
      .then((r) => r.json())
      .then((data) => {
        if (data.success && Array.isArray(data.data?.absentStudentIds)) setAbsentStudentIds(data.data.absentStudentIds)
      })
      .finally(() => setAbsenceLoading(false))
  }

  const toggleAbsence = async (slot: ScheduleSlot, studentId: number) => {
    const isAbsent = absentStudentIds.includes(studentId)
    setAbsenceSavingId(studentId)
    try {
      const res = await fetch(`/api/admin/classes/${slot.classId}/schedule/${slot.id}/absences`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ date: absenceDate, studentId, absent: !isAbsent }),
      })
      const data = await res.json()
      if (res.ok && data.success && Array.isArray(data.data?.absentStudentIds)) {
        setAbsentStudentIds(data.data.absentStudentIds)
      }
    } finally {
      setAbsenceSavingId(null)
    }
  }

  const handleAddRoom = async (e: React.FormEvent) => {
    e.preventDefault()
    const name = addRoomName.trim()
    if (!name) return
    setAddRoomSaving(true)
    setAddRoomError("")
    try {
      const body: { name: string; zone?: string; capacity: number } = {
        name,
        capacity: addRoomCapacity,
      }
      if (addRoomZone.trim()) body.zone = addRoomZone.trim()
      const res = await fetch("/api/admin/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setAddRoomOpen(false)
        setAddRoomName("")
        setAddRoomZone("")
        setAddRoomCapacity(30)
        fetchRooms()
      } else {
        setAddRoomError(data?.error || "Erreur")
      }
    } finally {
      setAddRoomSaving(false)
    }
  }

  return (
    <>
    <div className="space-y-6">
      <PageHeader
        title="Groupes de cours"
        subtitle="Créez des groupes de cours de soutien en choisissant un niveau et une année, puis ajoutez des élèves (max par groupe)."
        actionCards={[
          {
            title: "Créer un groupe",
            description: "Nouveau groupe pédagogique",
            icon: Plus,
            variant: "primary",
            onClick: () => {
              setCreateOpen(true)
              setCreateError("")
              setCreateFiliere("")
              setCreateAnnee("")
              setCreateCapacity(30)
            },
          },
          {
            title: "Supprimer tous les groupes",
            description: "Action irréversible — confirmation requise",
            icon: Trash2,
            disabled: isLoading,
            onClick: () => {
              setDeleteAllError("")
              setDeleteAllPhrase("")
              setDeleteAllOpen(true)
            },
          },
        ]}
      />

      <Dialog open={deleteAllOpen} onOpenChange={setDeleteAllOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-800">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              Supprimer tous les groupes
            </DialogTitle>
            <DialogDescription className="text-left space-y-2 pt-2">
              <span className="block text-slate-700">
                Cette action supprime <strong>tous les groupes</strong> de cours de soutien (pas seulement ceux
                visibles avec le filtre). Les élèves sont <strong>désaffectés</strong> des groupes ; les emplois du
                temps et messages de groupe associés sont supprimés.
              </span>
              <span className="block font-mono text-sm bg-slate-100 px-2 py-1 rounded border border-slate-200">
                {DELETE_ALL_CONFIRM}
              </span>
              <span className="block text-sm text-slate-600">
                Saisissez exactement cette phrase dans le champ ci-dessous pour confirmer.
              </span>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            {deleteAllError && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-md px-2 py-1.5">{deleteAllError}</p>
            )}
            <Input
              value={deleteAllPhrase}
              onChange={(e) => setDeleteAllPhrase(e.target.value)}
              placeholder={DELETE_ALL_CONFIRM}
              autoComplete="off"
              className="font-mono"
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setDeleteAllOpen(false)} disabled={deleteAllLoading}>
                Annuler
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={deleteAllLoading || deleteAllPhrase.trim() !== DELETE_ALL_CONFIRM}
                onClick={async () => {
                  setDeleteAllLoading(true)
                  setDeleteAllError("")
                  try {
                    const res = await fetch("/api/admin/classes/delete-all", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      credentials: "include",
                      body: JSON.stringify({ confirm: DELETE_ALL_CONFIRM }),
                    })
                    const data = await res.json()
                    if (!res.ok || !data.success) {
                      setDeleteAllError(data?.error ?? "Échec de la suppression")
                      return
                    }
                    setDeleteAllOpen(false)
                    setDeleteAllPhrase("")
                    setSelectedClass(null)
                    setClassStudents([])
                    setScheduleSlots([])
                    await fetchClasses()
                  } catch {
                    setDeleteAllError("Erreur réseau.")
                  } finally {
                    setDeleteAllLoading(false)
                  }
                }}
              >
                {deleteAllLoading ? "Suppression…" : "Supprimer définitivement"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={deleteOneOpen}
        onOpenChange={(open) => {
          setDeleteOneOpen(open)
          if (!open) {
            setDeleteOneClass(null)
            setDeleteOneError("")
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-800">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              Supprimer ce groupe ?
            </DialogTitle>
            <DialogDescription className="text-left pt-2">
              {deleteOneClass ? (
                <>
                  Le groupe <strong>{deleteOneClass.name}</strong> sera supprimé définitivement. Les{" "}
                  <strong>{deleteOneClass.studentCount}</strong> élève(s) seront{" "}
                  <strong>désaffectés</strong> du groupe (ils restent inscrits). L&apos;emploi du temps
                  et les messages de ce groupe seront supprimés.
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>
          {deleteOneError && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-md px-2 py-1.5">{deleteOneError}</p>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDeleteOneOpen(false)} disabled={deleteOneLoading}>
              Annuler
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteOneLoading || !deleteOneClass}
              onClick={async () => {
                if (!deleteOneClass) return
                setDeleteOneLoading(true)
                setDeleteOneError("")
                const id = deleteOneClass.id
                try {
                  const res = await fetch(`/api/admin/classes/${id}`, {
                    method: "DELETE",
                    credentials: "include",
                  })
                  const data = await res.json()
                  if (!res.ok || !data.success) {
                    setDeleteOneError(data?.error ?? "Échec de la suppression")
                    return
                  }
                  setDeleteOneOpen(false)
                  setDeleteOneClass(null)
                  setClasses((prev) => prev.filter((c) => c.id !== id))
                  if (selectedClass?.id === id) {
                    setSelectedClass(null)
                    setClassStudents([])
                    setAvailableStudents([])
                    setSelectedIds(new Set())
                    setScheduleSlots([])
                    setClassMessages([])
                    setMessageText("")
                    setScheduleOpen(false)
                  }
                  await fetchClasses()
                } catch {
                  setDeleteOneError("Erreur réseau.")
                } finally {
                  setDeleteOneLoading(false)
                }
              }}
            >
              {deleteOneLoading ? "Suppression…" : "Supprimer"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Upload className="w-5 h-5" />
            Importer l&apos;emploi du temps (Excel)
          </CardTitle>
          <CardDescription>
            1) Importez un EDT Excel, ou 2) chargez le jeu de test « groupe 15 élèves »
            (profs, élèves, parents, salles, modules, créneaux, notes, paiements).
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:flex-wrap">
          <input
            ref={edtImportInputRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (!file) return
              setEdtImportError("")
              setEdtImportMessage("")
              setEdtImportLoading(true)
              try {
                const fd = new FormData()
                fd.append("file", file)
                const res = await fetch("/api/admin/classes/schedule/import-xlsx", {
                  method: "POST",
                  credentials: "include",
                  body: fd,
                })
                const data = await res.json()
                if (data.success && (data.data?.created ?? 0) > 0) {
                  const imported = data.data?.classes?.[0] as
                    | { classId?: number; filiere?: string; name?: string }
                    | undefined
                  setEdtImportMessage(
                    `${data.data?.message ?? "Import réussi."}${
                      imported?.filiere ? ` → Niveau : ${imported.filiere}.` : ""
                    }`
                  )
                  await fetchClasses()
                  await fetchRooms()
                  if (imported?.filiere && (NIVEAUX as readonly string[]).includes(imported.filiere)) {
                    setFilterNiveau(imported.filiere as Niveau)
                  }
                  const firstImportedId = imported?.classId
                  if (firstImportedId) {
                    const clsRes = await fetch(`/api/admin/classes/${firstImportedId}`, { credentials: "include" })
                    const clsData = await clsRes.json()
                    if (clsData.success && clsData.data) {
                      if (clsData.data.annee) setFilterAnnee(clsData.data.annee)
                      setSelectedClass({
                        id: clsData.data.id,
                        name: clsData.data.name,
                        filiere: clsData.data.filiere,
                        annee: clsData.data.annee,
                        capacity: clsData.data.capacity,
                        studentCount: clsData.data.students?.length ?? 0,
                        referenceMonthlyFee: clsData.data.referenceMonthlyFee,
                      })
                    }
                  } else if (selectedClass?.id) {
                    const schedRes = await fetch(`/api/admin/classes/${selectedClass.id}/schedule`, {
                      credentials: "include",
                    })
                    const schedData = await schedRes.json()
                    if (schedData.success && Array.isArray(schedData.data)) {
                      setScheduleSlots(schedData.data)
                    }
                  }
                } else if (data.success) {
                  setEdtImportError(data.data?.message ?? "Aucun créneau importé.")
                } else {
                  setEdtImportError(data?.error ?? "Erreur lors de l'import.")
                }
              } catch {
                setEdtImportError("Erreur réseau.")
              } finally {
                setEdtImportLoading(false)
                if (edtImportInputRef.current) edtImportInputRef.current.value = ""
              }
            }}
          />
          <Button
            type="button"
            variant="secondary"
            disabled={edtImportLoading}
            onClick={() => edtImportInputRef.current?.click()}
          >
            {edtImportLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Import en cours…
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" />
                Choisir le fichier Excel
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={edtImportLoading}
            onClick={async () => {
              setEdtImportError("")
              setEdtImportMessage("")
              setEdtImportLoading(true)
              try {
                const res = await fetch("/api/admin/classes/schedule/import-xlsx", {
                  method: "POST",
                  credentials: "include",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ useBundled: true }),
                })
                const data = await res.json()
                if (data.success && (data.data?.created ?? 0) > 0) {
                  setEdtImportMessage(data.data?.message ?? "Import réussi.")
                  await fetchClasses()
                  await fetchRooms()
                } else {
                  setEdtImportError(data?.error ?? data.data?.message ?? "Erreur import serveur.")
                }
              } catch {
                setEdtImportError("Erreur réseau.")
              } finally {
                setEdtImportLoading(false)
              }
            }}
          >
            Importer EDT 2026-2027 (serveur)
          </Button>
          <Button
            type="button"
            variant="default"
            disabled={edtImportLoading}
            onClick={async () => {
              setEdtImportError("")
              setEdtImportMessage("")
              setEdtImportLoading(true)
              try {
                const res = await fetch("/api/admin/data/import-test-classe-15", {
                  method: "POST",
                  credentials: "include",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ useBundled: true }),
                })
                const data = await res.json()
                if (data.success) {
                  setEdtImportMessage(data.data?.message ?? "Données de test (groupe 15) importées.")
                  await fetchClasses()
                  await fetchRooms()
                  const cid = data.data?.classId as number | undefined
                  if (cid) {
                    const clsRes = await fetch(`/api/admin/classes/${cid}`, { credentials: "include" })
                    const clsData = await clsRes.json()
                    if (clsData.success && clsData.data) {
                      if (clsData.data.filiere) setFilterNiveau(clsData.data.filiere)
                      if (clsData.data.annee) setFilterAnnee(clsData.data.annee)
                      setSelectedClass({
                        id: clsData.data.id,
                        name: clsData.data.name,
                        filiere: clsData.data.filiere,
                        annee: clsData.data.annee,
                        capacity: clsData.data.capacity,
                        studentCount: clsData.data.students?.length ?? 0,
                        referenceMonthlyFee: clsData.data.referenceMonthlyFee,
                      })
                    }
                  }
                } else {
                  setEdtImportError(data?.error ?? "Erreur import données de test.")
                }
              } catch {
                setEdtImportError("Erreur réseau.")
              } finally {
                setEdtImportLoading(false)
              }
            }}
          >
            {edtImportLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Import…
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" />
                Charger données test (15 élèves)
              </>
            )}
          </Button>
          <input
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            id="test-classe-15-file"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (!file) return
              setEdtImportError("")
              setEdtImportMessage("")
              setEdtImportLoading(true)
              try {
                const fd = new FormData()
                fd.append("file", file)
                const res = await fetch("/api/admin/data/import-test-classe-15", {
                  method: "POST",
                  credentials: "include",
                  body: fd,
                })
                const data = await res.json()
                if (data.success) {
                  setEdtImportMessage(data.data?.message ?? "Import Excel test OK.")
                  await fetchClasses()
                  await fetchRooms()
                } else {
                  setEdtImportError(data?.error ?? "Erreur import.")
                }
              } catch {
                setEdtImportError("Erreur réseau.")
              } finally {
                setEdtImportLoading(false)
                e.target.value = ""
              }
            }}
          />
          <Button
            type="button"
            variant="outline"
            disabled={edtImportLoading}
            onClick={() => document.getElementById("test-classe-15-file")?.click()}
          >
            Importer mon Excel test (15)
          </Button>
          </div>
          {edtImportMessage && <p className="text-sm text-emerald-700">{edtImportMessage}</p>}
          {edtImportError && <p className="text-sm text-red-600">{edtImportError}</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5" />
            Liste des groupes
          </CardTitle>
          <CardDescription>
            Choisissez un niveau pour voir les groupes, y compris ceux sans année. Affinez avec l&apos;année si besoin. Cliquez sur un groupe pour gérer les élèves et l&apos;emploi du temps.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 mb-6">
            <p className="text-sm font-medium text-slate-900 mb-3">Filtres</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:items-end">
              <div className="space-y-2">
                <Label htmlFor="classes-filtre-niveau">Niveau</Label>
                <Select
                  value={filterNiveau ?? FILTER_NONE}
                  onValueChange={(v) => {
                    if (v === FILTER_NONE) {
                      setFilterNiveau(null)
                      setFilterAnnee(null)
                      return
                    }
                    setFilterNiveau(v as Niveau)
                    setFilterAnnee(null)
                  }}
                >
                  <SelectTrigger id="classes-filtre-niveau" className="w-full bg-white">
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
                <Label htmlFor="classes-filtre-annee">Année</Label>
                <Select
                  value={filterAnnee ?? FILTER_NONE}
                  disabled={!filterNiveau}
                  onValueChange={(v) => {
                    if (v === FILTER_NONE) {
                      setFilterAnnee(null)
                      return
                    }
                    setFilterAnnee(v)
                  }}
                >
                  <SelectTrigger id="classes-filtre-annee" className="w-full bg-white">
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
              <Button
                type="button"
                variant="outline"
                className="w-full sm:col-span-2 lg:col-span-1 lg:w-auto shrink-0"
                onClick={() => {
                  setFilterNiveau(null)
                  setFilterAnnee(null)
                }}
              >
                <X className="w-4 h-4 mr-2" />
                Réinitialiser
              </Button>
            </div>
          </div>
          {!filterNiveau ? (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/80 px-4 py-8 text-center text-sm text-slate-600">
              Sélectionnez un <strong>niveau</strong> (Primaire, Collège ou Lycée) pour afficher les groupes.
            </div>
          ) : null}
          {isLoading ? (
            <div className="text-center py-8 text-slate-500">Chargement...</div>
          ) : !filterNiveau ? null : classes.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              {filterAnnee
                ? `Aucun groupe pour ${filterNiveau} · ${filterAnnee}. Créez un groupe avec ces critères.`
                : `Aucun groupe pour ${filterNiveau}.`}
            </div>
          ) : (
            <div className="space-y-2">
              {classes.map((c) => (
                <div
                  key={c.id}
                  className={`flex items-center justify-between gap-2 p-4 border rounded-lg cursor-pointer transition-colors ${
                    selectedClass?.id === c.id ? "bg-blue-50 border-blue-200" : "hover:bg-slate-50"
                  }`}
                  onClick={() => setSelectedClass(c)}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                      <Users className="w-5 h-5 text-slate-600" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900">{c.name}</p>
                      <p className="text-sm text-slate-500">
                        {c.filiere ?? "—"}
                        {c.annee ? ` · ${c.annee}` : ""} · {c.studentCount}/{c.capacity} élèves
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <Badge variant="outline">{c.capacity} max</Badge>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-9 w-9 border-red-200 text-red-700 hover:bg-red-50"
                      title="Supprimer ce groupe"
                      aria-label={`Supprimer le groupe ${c.name}`}
                      onClick={() => {
                        setDeleteOneError("")
                        setDeleteOneClass(c)
                        setDeleteOneOpen(true)
                      }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="w-5 h-5" />
            Salles
          </CardTitle>
          <CardDescription>
            Liste des salles utilisables dans l&apos;emploi du temps. Indiquez le nombre de places par salle : la génération automatique choisit une salle adaptée à l&apos;effectif du groupe.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setAddRoomError("")
                setAddRoomName("")
                setAddRoomZone("")
                setAddRoomCapacity(30)
                setAddRoomOpen(true)
              }}
            >
              <Plus className="w-4 h-4 mr-1" />
              Ajouter une salle
            </Button>
          </div>
          {rooms.length === 0 ? (
            <p className="text-sm text-slate-500">Aucune salle. Cliquez sur « Ajouter une salle » pour en créer.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {rooms.map((r) => (
                <li key={r.id}>
                  <Badge variant="secondary" className="font-normal">
                    {r.name}
                    {r.zone ? ` · ${r.zone}` : ""}
                    {` · ${r.capacity} places`}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {selectedClass && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <CardTitle>Groupe « {selectedClass.name} »</CardTitle>
                <CardDescription>
                  Élèves dans ce groupe. Vous pouvez en retirer ou en ajouter (max {selectedClass.capacity}).
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                className="border-red-200 text-red-700 hover:bg-red-50 shrink-0"
                onClick={() => {
                  setDeleteOneError("")
                  setDeleteOneClass(selectedClass)
                  setDeleteOneOpen(true)
                }}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Supprimer ce groupe
              </Button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Label htmlFor="class-annee" className="text-sm font-medium text-slate-600">
                Année :
              </Label>
              <select
                id="class-annee"
                value={selectedClass.annee ?? ""}
                onChange={async (e) => {
                  const val = e.target.value || null
                  const res = await fetch(`/api/admin/classes/${selectedClass.id}`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    credentials: "include",
                    body: JSON.stringify({ annee: val || null }),
                  })
                  if (res.ok) {
                    setSelectedClass((c) => (c ? { ...c, annee: val } : null))
                    setClasses((prev) =>
                      prev.map((c) => (c.id === selectedClass.id ? { ...c, annee: val } : c))
                    )
                  }
                }}
                className="flex h-8 w-[180px] rounded-md border border-slate-200 bg-white px-2 py-1 text-sm"
              >
                <option value="">Non définie</option>
                {ANNEES.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
              {!selectedClass.annee && (
                <span className="text-xs text-amber-600">
                  Définir une année (1ère à 5ème) pour utiliser « Générer automatiquement ».
                </span>
              )}
            </div>
            <div className="mt-3 flex flex-wrap items-end gap-2">
              <div className="flex flex-col gap-1 max-w-md">
                <Label htmlFor="class-ref-fee" className="text-sm font-medium text-slate-600">
                  Mensualité de référence (MAD)
                </Label>
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    id="class-ref-fee"
                    type="text"
                    inputMode="decimal"
                    className="h-8 w-36"
                    value={referenceFeeDraft}
                    onChange={(e) => setReferenceFeeDraft(e.target.value)}
                    disabled={referenceFeeSaving}
                    placeholder="Ex. 2500"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={referenceFeeSaving}
                    onClick={() => void saveReferenceMonthlyFee()}
                  >
                    {referenceFeeSaving ? "…" : "Enregistrer"}
                  </Button>
                </div>
                {referenceFeeError ? <p className="text-xs text-red-600">{referenceFeeError}</p> : null}
                <p className="text-xs text-slate-500">
                  Préremplit les montants sur la page Trésorerie pour les élèves de ce groupe (chaque ligne reste modifiable).
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h3 className="text-sm font-medium text-slate-700 mb-2">
                Élèves inscrits ({classStudents.length}/{selectedClass.capacity})
              </h3>
              {loadingDetail ? (
                <p className="text-sm text-slate-500">Chargement…</p>
              ) : classStudents.length === 0 ? (
                <p className="text-sm text-slate-500">Aucun élève dans ce groupe.</p>
              ) : (
                <ul className="space-y-2">
                  {classStudents.map((s) => (
                    <li
                      key={s.id}
                      className="flex items-center justify-between py-2 px-3 bg-slate-50 rounded-lg"
                    >
                      <span className="text-sm">
                        {s.firstName} {s.lastName} · {s.email}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600"
                        onClick={(e) => { e.stopPropagation(); handleRemoveStudent(s.id); }}
                      >
                        <X className="w-4 h-4 mr-1" />
                        Retirer
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {selectedClass.studentCount < selectedClass.capacity && (
              <div>
                <h3 className="text-sm font-medium text-slate-700 mb-2">
                  <UserPlus className="w-4 h-4 inline mr-1" />
                  Ajouter des élèves
                </h3>
                {addError && <p className="text-sm text-red-600 mb-2">{addError}</p>}
                {availableStudents.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Aucun élève inscrit à cette matière en attente de groupe. Inscrivez les élèves depuis le catalogue des matières.
                  </p>
                ) : (
                  <>
                    <ul className="space-y-1 max-h-48 overflow-y-auto border rounded-lg p-2 mb-2">
                      {availableStudents.map((s) => (
                        <li key={s.id} className="flex items-center gap-2 py-1.5">
                          <input
                            type="checkbox"
                            checked={selectedIds.has(s.id)}
                            onChange={() => toggleSelect(s.id)}
                            disabled={classStudents.length + selectedIds.size >= selectedClass.capacity && !selectedIds.has(s.id)}
                          />
                          <span className="text-sm">
                            {s.firstName} {s.lastName} · {s.email}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <Button
                      disabled={selectedIds.size === 0 || adding}
                      onClick={handleAddStudents}
                    >
                      {adding ? "Ajout…" : `Ajouter la sélection (${selectedIds.size})`}
                    </Button>
                  </>
                )}
              </div>
            )}

            <div>
              <h3 className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                <CalendarClock className="w-4 h-4" />
                Emploi du temps
              </h3>
              {scheduleSlots.length === 0 ? (
                <p className="text-sm text-slate-500 mb-2">Aucun créneau. Ajoutez des cours pour ce groupe.</p>
              ) : (
                <>
                  <DesktopOnlyTableNotice label="Cet emploi du temps" />
                  <div className="admin-table-wrap mb-2">
                  <table className="admin-table admin-table--grid">
                    <thead>
                      <tr>
                        <th className="w-16 text-left">Heure</th>
                        {DAYS.map((d) => (
                          <th key={d}>{d}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {scheduleTimeAxis.map((timeLabel, rowIndex) => (
                        <tr key={timeLabel} className="border-b border-slate-100 last:border-b-0">
                          <td className="border-r border-slate-200 p-1.5 text-slate-500 font-medium w-16">
                            {timeLabel}
                          </td>
                          {DAYS.map((_dayLabel, dayIndex) => {
                            const slot = scheduleSlots.find(
                              (s) =>
                                s.dayOfWeek === dayIndex &&
                                rowIndex >= timeToRowIndex(s.startTime, scheduleTimeAxis) &&
                                rowIndex < timeToRowIndex(s.endTime, scheduleTimeAxis)
                            )
                            const isStart = slot && rowIndex === timeToRowIndex(slot.startTime, scheduleTimeAxis)
                            const rowSpan =
                              slot && isStart
                                ? Math.max(
                                    1,
                                    timeToRowIndex(slot.endTime, scheduleTimeAxis) -
                                      timeToRowIndex(slot.startTime, scheduleTimeAxis)
                                  )
                                : 1
                            if (slot && !isStart) return null
                            if (slot && isStart) {
                              return (
                                <td
                                  key={dayIndex}
                                  rowSpan={rowSpan}
                                  className="border-r border-slate-200 p-0 align-top last:border-r-0"
                                >
                                  <div className="flex h-full min-h-[2.5rem] flex-col rounded bg-blue-500/90 p-2 text-white shadow-sm">
                                    <span className="font-semibold">{slot.subject}</span>
                                    <span className="text-xs opacity-95">
                                      {slot.professorDisplayName ??
                                        (slot.professor
                                          ? [slot.professor.firstName, slot.professor.lastName].filter(Boolean).join(" ") ||
                                            slot.professor.email ||
                                            "Non assigné"
                                          : "Non assigné")}
                                    </span>
                                    {slot.room && <span className="text-xs opacity-95">{slot.room}</span>}
                                    <span className="text-xs opacity-90">
                                      {slot.startTime} – {slot.endTime}
                                    </span>
                                    <div className="mt-1 flex gap-1">
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 w-fit text-white hover:bg-white/20"
                                        onClick={(e) => { e.stopPropagation(); openAbsenceDialog(slot); }}
                                        title="Gérer les absences"
                                      >
                                        <UserX className="w-3.5 h-3.5" />
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 w-fit text-white hover:bg-white/20"
                                        onClick={(e) => { e.stopPropagation(); handleDeleteSlot(slot.id); }}
                                        title="Supprimer le créneau"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </Button>
                                    </div>
                                  </div>
                                </td>
                              )
                            }
                            return (
                              <td key={dayIndex} className="border-r border-slate-100 p-1.5 last:border-r-0" />
                            )
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                </>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setScheduleError("")
                    setScheduleForm({
                      classId: selectedClass?.id ?? classes[0]?.id ?? null,
                      dayOfWeek: 0,
                      startTime: "08:30",
                      endTime: "10:30",
                      subject: "",
                      room: "",
                      professorId: null,
                    })
                    setScheduleOpen(true)
                  }}
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Ajouter un créneau
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!selectedClass || generateScheduleLoading}
                  onClick={async () => {
                    if (!selectedClass) return
                    setGenerateScheduleError("")
                    setGenerateScheduleLoading(true)
                    try {
                      const res = await fetch(`/api/admin/classes/${selectedClass.id}/schedule/generate`, {
                        method: "POST",
                        credentials: "include",
                      })
                      const data = await res.json()
                      if (data.success && Array.isArray(data.data?.slots)) {
                        setScheduleSlots(data.data.slots)
                        setGenerateScheduleError(
                          (data.data.created ?? 0) === 0
                            ? "Aucun créneau généré. Vérifiez les modules (Modules par année) et les disponibilités des professeurs (Personnel)."
                            : ""
                        )
                      } else {
                        setGenerateScheduleError(data?.error ?? "Erreur lors de la génération.")
                      }
                    } catch {
                      setGenerateScheduleError("Erreur réseau.")
                    } finally {
                      setGenerateScheduleLoading(false)
                    }
                  }}
                >
                  <Sparkles className="w-4 h-4 mr-1" />
                  {generateScheduleLoading ? "Génération…" : "Générer automatiquement"}
                </Button>
                {scheduleSlots.length > 0 && selectedClass && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => downloadSchedulePdf(selectedClass.name, scheduleSlots)}
                      title="Télécharger en PDF"
                    >
                      <FileText className="w-4 h-4 mr-1" />
                      PDF
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => downloadScheduleExcel(selectedClass.name, scheduleSlots)}
                      title="Télécharger en Excel"
                    >
                      <FileSpreadsheet className="w-4 h-4 mr-1" />
                      Excel
                    </Button>
                  </>
                )}
              </div>
              {generateScheduleError && (
                <div className="text-sm text-red-600 mt-2">
                  {generateScheduleError.includes("Modules par année") ? (
                    <>
                      {generateScheduleError.split(/(Modules par année|Personnel)/).map((part, i) =>
                        part === "Modules par année" ? (
                          <Link
                            key={i}
                            href="/admin/modules-par-annee"
                            className="font-medium underline underline-offset-2 hover:text-red-700"
                          >
                            Modules par année
                          </Link>
                        ) : part === "Personnel" ? (
                          <Link
                            key={i}
                            href="/admin/personnel"
                            className="font-medium underline underline-offset-2 hover:text-red-700"
                          >
                            Personnel
                          </Link>
                        ) : (
                          part
                        )
                      )}
                    </>
                  ) : (
                    generateScheduleError
                  )}
                </div>
              )}
            </div>

            <div>
              <h3 className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                Envoyer un message au groupe
              </h3>
              <p className="text-xs text-slate-500 mb-2">
                Les élèves de ce groupe verront le message dans « Messages du groupe » sur leur tableau de bord.
              </p>
              <form
                onSubmit={async (e) => {
                  e.preventDefault()
                  if (!selectedClass || !messageText.trim() || messageSending) return
                  setMessageSending(true)
                  setMessageError("")
                  try {
                    const res = await fetch(`/api/admin/classes/${selectedClass.id}/messages`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      credentials: "include",
                      body: JSON.stringify({ text: messageText.trim() }),
                    })
                    const data = await res.json()
                    if (res.ok && data.success && data.data) {
                      setClassMessages((prev) => [data.data, ...prev])
                      setMessageText("")
                    } else {
                      setMessageError(data?.error || "Erreur")
                    }
                  } finally {
                    setMessageSending(false)
                  }
                }}
                className="space-y-2 mb-4"
              >
                {messageError && <p className="text-sm text-red-600">{messageError}</p>}
                <textarea
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm min-h-[80px] resize-y"
                  placeholder="Votre message aux élèves du groupe..."
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  maxLength={2000}
                  rows={3}
                />
                <div className="flex items-center gap-2">
                  <Button type="submit" disabled={!messageText.trim() || messageSending} size="sm">
                    <Send className="w-4 h-4 mr-1" />
                    {messageSending ? "Envoi…" : "Envoyer au groupe"}
                  </Button>
                  <span className="text-xs text-slate-400">{messageText.length}/2000</span>
                </div>
              </form>
              {classMessages.length > 0 && (
                <div className="border rounded-lg p-2 bg-slate-50/50 max-h-48 overflow-y-auto">
                  <p className="text-xs font-medium text-slate-600 mb-2">Messages envoyés</p>
                  <ul className="space-y-2">
                    {classMessages.map((m) => (
                      <li key={m.id} className="text-sm border-b border-slate-100 pb-2 last:border-0">
                        <span className="text-slate-500">
                          {m.admin ? `${m.admin.firstName ?? ""} ${m.admin.lastName ?? ""}`.trim() || "Admin" : "Admin"} ·{" "}
                          {new Date(m.createdAt).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}
                        </span>
                        <p className="text-slate-700 mt-0.5 whitespace-pre-wrap">{m.text}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

    </div>

      {/* Créneau : <dialog> natif (top layer navigateur = toujours visible) */}
      <style dangerouslySetInnerHTML={{ __html: ".schedule-dialog::backdrop, .create-class-dialog::backdrop, .add-room-dialog::backdrop, .absence-dialog::backdrop { background: rgba(0,0,0,0.5); } .schedule-dialog, .create-class-dialog, .add-room-dialog, .absence-dialog { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); margin: 0; }" }} />
      <dialog
        ref={scheduleDialogRef}
        onClose={() => setScheduleOpen(false)}
        className="schedule-dialog w-[min(384px,calc(100vw-2rem))] max-h-[85vh] overflow-y-auto rounded-lg border border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-center justify-between mb-2">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Ajouter un créneau</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Définir un cours dans l&apos;emploi du temps (jour, horaire, matière, salle).
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0"
            onClick={() => setScheduleOpen(false)}
            aria-label="Fermer"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
        <form ref={scheduleFormRef} onSubmit={handleSubmitSchedule} className="space-y-4 pt-2">
          {scheduleError && <p className="text-sm text-red-600">{scheduleError}</p>}
          <div>
            <Label>Groupe</Label>
            <select
              required
              value={scheduleForm.classId != null ? String(scheduleForm.classId) : ""}
              onChange={(e) =>
                setScheduleForm((prev) => ({
                  ...prev,
                  classId: e.target.value === "" ? null : parseInt(e.target.value, 10),
                }))
              }
              className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-blue-500/20 focus-visible:border-blue-500"
            >
              <option value="">Choisir un groupe</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.studentCount}/{c.capacity})
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label>Jour</Label>
            <select
              value={String(scheduleForm.dayOfWeek)}
              onChange={(e) => setScheduleForm({ ...scheduleForm, dayOfWeek: parseInt(e.target.value, 10) })}
              className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-blue-500/20 focus-visible:border-blue-500"
            >
              {DAYS.map((label, i) => (
                <option key={i} value={i}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label>Début</Label>
              <select
                value={scheduleForm.startTime}
                onChange={(e) => {
                  const startTime = e.target.value
                  setScheduleForm((prev) => {
                    const endsAfter = FORM_TIME_OPTIONS.filter((t) => t > startTime)
                    const endTime =
                      prev.endTime <= startTime ? (endsAfter[0] ?? prev.endTime) : prev.endTime
                    return { ...prev, startTime, endTime }
                  })
                }}
                className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-blue-500/20 focus-visible:border-blue-500"
              >
                {FORM_TIME_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>Fin</Label>
              <select
                value={scheduleForm.endTime}
                onChange={(e) => setScheduleForm({ ...scheduleForm, endTime: e.target.value })}
                className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-blue-500/20 focus-visible:border-blue-500"
              >
                {FORM_TIME_OPTIONS.filter((t) => t > scheduleForm.startTime).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <Label>Module / Matière</Label>
            {classes.find(c => c.id === scheduleForm.classId)?.subjectId ? <Input readOnly value={scheduleForm.subject} aria-label="Matière du groupe" /> : <>
            <p className="text-xs text-slate-500 mb-1.5">
              Modules issus des professeurs. Choisissez un module ou saisissez librement (Autre).
            </p>
            <select
              value={scheduleModulesList.includes(scheduleForm.subject) ? scheduleForm.subject : scheduleForm.subject ? "__autre" : ""}
              onChange={(e) =>
                setScheduleForm((prev) => ({
                  ...prev,
                  subject: e.target.value === "__autre" ? "" : e.target.value,
                  professorId: null,
                }))
              }
              className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-blue-500/20 focus-visible:border-blue-500"
            >
              <option value="">Choisir un module</option>
              {scheduleModulesList.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
              <option value="__autre">Autre (saisie libre)</option>
            </select>
            {(scheduleForm.subject === "" || !scheduleModulesList.includes(scheduleForm.subject)) && (
              <Input
                className="mt-2"
                value={scheduleForm.subject}
                onChange={(e) => setScheduleForm((prev) => ({ ...prev, subject: e.target.value }))}
                placeholder="Ex. Mathématiques, Physique"
                required
              />
            )}</>}

          </div>
          <div>
            <Label>Professeur</Label>
            <select
              value={scheduleForm.professorId != null ? String(scheduleForm.professorId) : ""}
              onChange={(e) =>
                setScheduleForm((prev) => ({
                  ...prev,
                  professorId: e.target.value === "" ? null : parseInt(e.target.value, 10),
                }))
              }
              className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-blue-500/20 focus-visible:border-blue-500"
            >
              <option value="">Aucun / non assigné</option>
              {professorsForModule.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.firstName} {p.lastName}
                  {p.modules ? ` (${p.modules})` : ""}
                </option>
              ))}
            </select>
          </div>
          <div ref={roomSelectRef}>
            <Label>Salle</Label>
            <p className="text-xs text-slate-500 mb-1.5">
              Effectif du groupe pour ce créneau : {scheduleHeadcount} élève(s). Les salles trop petites sont grisées.
            </p>
            <select
              value={
                rooms.some(
                  (r) => (r.zone ? `${r.name} · ${r.zone}` : r.name) === scheduleForm.room
                )
                  ? scheduleForm.room
                  : "__autre"
              }
              onChange={(e) =>
                setScheduleForm((prev) => ({ ...prev, room: e.target.value === "__autre" ? "" : e.target.value }))
              }
              className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-blue-500/20 focus-visible:border-blue-500"
            >
              <option value="">— Choisir une salle —</option>
              {rooms.map((r) => {
                const roomValue = r.zone ? `${r.name} · ${r.zone}` : r.name
                const tooSmall = r.capacity < scheduleHeadcount
                return (
                  <option key={r.id} value={roomValue} disabled={tooSmall}>
                    {roomValue} ({r.capacity} places){tooSmall ? " — trop petite" : ""}
                  </option>
                )
              })}
              <option value="__autre">Autre (saisie libre)</option>
            </select>
            {(scheduleForm.room === "" ||
              !rooms.some(
                (r) => (r.zone ? `${r.name} · ${r.zone}` : r.name) === scheduleForm.room
              )) && (
              <Input
                className="mt-2"
                value={scheduleForm.room}
                onChange={(e) => setScheduleForm((prev) => ({ ...prev, room: e.target.value }))}
                placeholder="Ex. Amphi A, Salle 8"
              />
            )}
            {unavailableRooms.length > 0 && (
              <p className="text-xs text-amber-700 mt-1.5">
                Salles non disponibles à ce créneau : {unavailableRooms.join(", ")}
              </p>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setScheduleOpen(false)}>
              Annuler
            </Button>
            <Button
              type="submit"
              disabled={
                !scheduleForm.classId ||
                !scheduleForm.subject.trim() ||
                scheduleSaving ||
                classes.length === 0
              }
            >
              {scheduleSaving ? "Ajout…" : "Ajouter"}
            </Button>
          </div>
        </form>
      </dialog>

    <dialog
        ref={createClassDialogRef}
        onClose={() => setCreateOpen(false)}
        className="create-class-dialog w-[min(384px,calc(100vw-2rem))] max-h-[85vh] overflow-y-auto rounded-lg border border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-center justify-between mb-2">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Créer un groupe</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Choisissez la matière et l’année pédagogique. Chaque groupe possède ses élèves et ses horaires pour la période scolaire courante.
            </p>
          </div>
          <Button type="button" variant="ghost" size="icon" className="shrink-0" onClick={() => setCreateOpen(false)} aria-label="Fermer">
            <X className="w-4 h-4" />
          </Button>
        </div>
        <form onSubmit={handleCreateClass} className="space-y-4 pt-2">
          <div><Label>Matière</Label><select required className="h-10 w-full rounded-md border px-3" value={createSubjectId} onChange={e => setCreateSubjectId(e.target.value)}><option value="">Choisir une matière</option>{centreSubjects.filter(s => s.active).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
          {createError && <p className="text-sm text-red-600">{createError}</p>}
          <div>
              <Label>Niveau</Label>
            <select
              required
              value={createFiliere || ""}
              onChange={(e) => { setCreateFiliere(e.target.value); setCreateAnnee("") }}
              className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-blue-500/20 focus-visible:border-blue-500"
            >
              <option value="">Choisir un niveau</option>
              {FILIERES.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>
          <div>
              <Label>Année pédagogique</Label>
            <select
              value={createAnnee || ""}
              onChange={(e) => setCreateAnnee(e.target.value)}
              disabled={!createFiliere}
              className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-blue-500/20 focus-visible:border-blue-500 disabled:opacity-60"
            >
              <option value="">{createFiliere ? "Choisir une année" : "Choisir un niveau d'abord"}</option>
              {(createFiliere ? ANNEE_PAR_NIVEAU[createFiliere as Niveau] : []).map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>
          <div>
            <Label>Effectif prévu (places max)</Label>
            <Input
              type="number"
              min={1}
              max={200}
              value={createCapacity}
              onChange={(e) => setCreateCapacity(parseInt(e.target.value, 10) || 30)}
              placeholder="30"
            />
            <p className="text-xs text-slate-500 mt-1">
              Utilisé pour limiter les inscriptions et choisir une salle adaptée lors de la génération de l&apos;emploi du temps.
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Annuler</Button>
            <Button type="submit" disabled={!createFiliere.trim() || !createAnnee || !createSubjectId || isCreating}>
              {isCreating ? "Création…" : "Créer"}
            </Button>
          </div>
        </form>
      </dialog>

      <dialog
        ref={addRoomDialogRef}
        onClose={() => setAddRoomOpen(false)}
        className="add-room-dialog w-[min(384px,calc(100vw-2rem))] max-h-[85vh] overflow-y-auto rounded-lg border border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-center justify-between mb-2">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Ajouter une salle</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Nom, zone (campus) et nombre de places. La génération de l&apos;emploi du temps choisira une salle adaptée à l&apos;effectif.
            </p>
          </div>
          <Button type="button" variant="ghost" size="icon" className="shrink-0" onClick={() => setAddRoomOpen(false)} aria-label="Fermer">
            <X className="w-4 h-4" />
          </Button>
        </div>
        <form onSubmit={handleAddRoom} className="space-y-4 pt-2">
          {addRoomError && <p className="text-sm text-red-600">{addRoomError}</p>}
          <div>
            <Label>Zone / Campus (optionnel)</Label>
            <Input
              value={addRoomZone}
              onChange={(e) => setAddRoomZone(e.target.value)}
              placeholder="Ex. Campus Nord, Campus Sud, Site A"
            />
          </div>
          <div>
            <Label>Nom de la salle</Label>
            <Input
              value={addRoomName}
              onChange={(e) => setAddRoomName(e.target.value)}
              placeholder="Ex. Amphi A, Salle 8"
              required
            />
          </div>
          <div>
            <Label>Nombre de places (élèves max)</Label>
            <Input
              type="number"
              min={1}
              max={500}
              value={addRoomCapacity}
              onChange={(e) => setAddRoomCapacity(parseInt(e.target.value, 10) || 30)}
              placeholder="30"
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setAddRoomOpen(false)}>Annuler</Button>
            <Button type="submit" disabled={!addRoomName.trim() || addRoomSaving}>
              {addRoomSaving ? "Ajout…" : "Ajouter"}
            </Button>
          </div>
        </form>
      </dialog>

      <dialog
        ref={absenceDialogRef}
        onClose={() => setAbsenceDialogOpen(false)}
        className="absence-dialog w-[min(400px,calc(100vw-2rem))] max-h-[85vh] overflow-y-auto rounded-lg border border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Gestion des absences</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              {absenceSlot && (
                <>
                  {absenceSlot.subject} · {DAYS[absenceSlot.dayOfWeek]} {absenceSlot.startTime}–{absenceSlot.endTime}
                </>
              )}
            </p>
          </div>
          <Button type="button" variant="ghost" size="icon" className="shrink-0" onClick={() => setAbsenceDialogOpen(false)} aria-label="Fermer">
            <X className="w-4 h-4" />
          </Button>
        </div>
        {absenceSlot && (
          <>
            <div className="mb-3">
              <Label>Date</Label>
              <Input
                type="date"
                value={absenceDate}
                onChange={(e) => {
                  const d = e.target.value
                  setAbsenceDate(d)
                  fetchAbsencesForDate(absenceSlot, d)
                }}
                className="mt-1"
              />
            </div>
            {absenceLoading ? (
              <p className="text-sm text-slate-500">Chargement…</p>
            ) : (
              <div className="space-y-1.5 max-h-64 overflow-y-auto border rounded-lg p-2">
                <p className="text-xs font-medium text-slate-600 mb-2">Liste des élèves – cliquer pour marquer absent / présent</p>
                {classStudents.length === 0 ? (
                  <p className="text-sm text-slate-500">Aucun élève dans ce groupe.</p>
                ) : (
                  classStudents.map((s) => {
                    const isAbsent = absentStudentIds.includes(s.id)
                    const saving = absenceSavingId === s.id
                    return (
                      <div
                        key={s.id}
                        className={`flex items-center justify-between rounded-md px-2 py-1.5 text-sm ${isAbsent ? "bg-red-50" : "bg-slate-50"}`}
                      >
                        <span className={isAbsent ? "text-red-700 line-through" : "text-slate-900"}>
                          {s.firstName} {s.lastName}
                        </span>
                        <Button
                          type="button"
                          variant={isAbsent ? "default" : "outline"}
                          size="sm"
                          className="h-7 text-xs"
                          disabled={saving}
                          onClick={() => toggleAbsence(absenceSlot, s.id)}
                        >
                          {saving ? "…" : isAbsent ? <><UserCheck className="w-3.5 h-3.5 mr-1" /> Présent</> : <><UserX className="w-3.5 h-3.5 mr-1" /> Absent</>}
                        </Button>
                      </div>
                    )
                  })
                )}
              </div>
            )}
          </>
        )}
      </dialog>
    </>
  )
}
