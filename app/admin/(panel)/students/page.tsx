/**
 * Admin Students Management Page
 * 
 * Full CRUD interface for managing students
 */

"use client"

import { useState, useEffect, useRef, useMemo } from 'react'
import { NIVEAUX, TOUTES_ANNEES, ANNEE_PAR_NIVEAU, type Niveau } from '@/lib/school-levels'
// import { useRouter } from 'next/navigation' // Unused for now
import { motion } from 'framer-motion'
import {
  Plus,
  Edit,
  Archive,
  X,
  Users,
  Loader2,
  UserPlus,
  ImageIcon,
  GraduationCap,
  Layers,
  Download,
} from 'lucide-react'
import { Button } from '@/frontend/components/ui/button'
import { Input } from '@/frontend/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/frontend/components/ui/card'
import {
  PageHeader,
  AdminFilterPanel,
  AdminFilterField,
  AdminSearchInput,
} from '@/frontend/components/admin-ui'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/frontend/components/ui/select'
import { Label } from '@/frontend/components/ui/label'

interface Classe {
  id: number
  name: string
  capacity: number
  studentCount: number
  filiere?: string | null
  annee?: string | null
}

/** Groupes valides pour l’UI : seulement filière = cycle officiel (exclut les anciens libellés type « Génie … »). */
function isSchoolCycleClasse(c: Classe): boolean {
  return Boolean(c.filiere && (NIVEAUX as readonly string[]).includes(c.filiere))
}

function formatClasseOptionLabel(c: Classe): string {
  const cycle = [c.filiere, c.annee].filter(Boolean).join(' · ')
  return cycle ? `${cycle} — ${c.name} (${c.studentCount ?? 0}/${c.capacity})` : `${c.name} (${c.studentCount ?? 0}/${c.capacity})`
}

interface Student {
  id: number
  firstName: string
  lastName: string
  email: string
  fatherName?: string | null
  motherName?: string | null
  registrationNumber?: string | null
  cin?: string | null
  phone?: string | null
  address?: string | null
  postalCode?: string | null
  city?: string | null
  tutorFullName?: string | null
  tutorPhone?: string | null
  tutorRelation?: string | null
  dateOfBirth?: string | null
  placeOfBirth?: string | null
  filiere: string
  annee: string
  classId: number | null
  financialStatus?: 'PAID' | 'UNPAID'
  isLoginBlocked?: boolean
  loginBlockedMessage?: string | null
  createdAt: string
  updatedAt: string
  classe?: { id: number; name: string; capacity: number; filiere?: string | null; annee?: string | null } | null
  absenceCount?: number
  absenceUnjustifiedCount?: number
  twoFactorEnabled?: boolean
  parentId?: number | null
  parent?: {
    id: number
    email: string
    firstName: string | null
    lastName: string | null
  } | null
  /** Présent uniquement hors liste (fiche détaillée / édition) */
  photoUrl?: string | null
  /** Liste paginée : pas de photoUrl, seulement indicateur */
  hasPhoto?: boolean
  _count?: {
    attestations: number
    messages: number
    classAbsences: number
  }
}

function formatDateFr(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
}

function dateInputValue(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export default function AdminStudentsPage() {
  // const router = useRouter() // Unused for now
  const [students, setStudents] = useState<Student[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [dossierStatus, setDossierStatus] = useState("active")
  const [filiereFilter, setFiliereFilter] = useState('all')
  const [anneeFilter, setAnneeFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [editingStudent, setEditingStudent] = useState<Student | null>(null)
  const [listError, setListError] = useState<string | null>(null)
  const [classes, setClasses] = useState<Classe[]>([])
  const [classFilter, setClassFilter] = useState('all')
  const [generateDialogOpen, setGenerateDialogOpen] = useState(false)
  const [generateClassId, setGenerateClassId] = useState('')
  const [generateCount, setGenerateCount] = useState(10)
  const [generateLoading, setGenerateLoading] = useState(false)
  const [generateMessage, setGenerateMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null)
  const [autoAssignLoading, setAutoAssignLoading] = useState(false)
  const [autoAssignMessage, setAutoAssignMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null)
  const [detailStudent, setDetailStudent] = useState<Student | null>(null)
  const [detailSchedule, setDetailSchedule] = useState<{
    subjects: string[]
    slots: Array<{
      id: number
      dayOfWeek: number
      startTime: string
      endTime: string
      subject: string
      room: string | null
      className: string
    }>
  } | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)
  const [pdfDownloadingId, setPdfDownloadingId] = useState<number | null>(null)

  const classesSchoolCycle = useMemo(() => classes.filter(isSchoolCycleClasse), [classes])

  /** Formulaire élève : groupes du cycle uniquement ; si l’élève en édition est dans une ancienne classe, on l’ajoute pour ne pas casser l’affectation. */
  const classesForStudentForm = useMemo(() => {
    const base = classes.filter(isSchoolCycleClasse)
    const sid = editingStudent?.classId
    if (sid == null) return base
    const current = classes.find((c) => c.id === sid)
    if (current && !isSchoolCycleClasse(current) && !base.some((c) => c.id === current.id)) {
      return [...base, current]
    }
    return base
  }, [classes, editingStudent?.classId])

  const fetchClasses = async () => {
    try {
      const res = await fetch('/api/admin/classes', { credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        if (data.success) setClasses(data.data ?? [])
      }
    } catch {
      setClasses([])
    }
  }

  const fetchStudents = async (pageOverride?: number) => {
    const pageToUse = pageOverride ?? page
    const params = new URLSearchParams({
      page: pageToUse.toString(),
      pageSize: '20', status: dossierStatus,
      ...(search && { q: search }),
      ...(filiereFilter && filiereFilter !== 'all' && { filiere: filiereFilter }),
      ...(anneeFilter && anneeFilter !== 'all' && { annee: anneeFilter }),
      ...(classFilter && classFilter !== 'all' && { classId: classFilter }),
    })

    try {
      const res = await fetch(`/api/admin/students?${params}`, {
        credentials: 'include',
      })

      if (!res.ok) {
        let msg = 'Impossible de charger la liste des élèves.'
        try {
          const data = await res.json()
          if (data?.error) msg = data.error
        } catch {
          msg = res.status === 401 ? 'Session expirée. Reconnectez-vous.' : msg
        }
        setListError(msg)
        setStudents([])
        return
      }

      setListError(null)
      const data = await res.json()
      if (data.success) {
        setStudents(data.data.items ?? [])
        setTotalPages(data.data.pagination?.totalPages ?? 1)
        if (pageOverride !== undefined) setPage(pageOverride)
      }
    } catch {
      setListError('Erreur réseau. Vérifiez votre connexion.')
      setStudents([])
    }
  }

  useEffect(() => {
    fetchClasses()
  }, [])

  useEffect(() => {
    let cancelled = false
    setListError(null)
    setIsLoading(true)
    fetchStudents()
      .then(() => { if (!cancelled) setIsLoading(false) })
      .catch(() => {
        if (!cancelled) {
          setIsLoading(false)
          setListError('Erreur lors du chargement.')
        }
      })
    return () => { cancelled = true }
  }, [page, search, filiereFilter, anneeFilter, classFilter, dossierStatus])

  const handleDelete = async (id: number) => {
    if (!confirm('Archiver ce dossier et terminer ses inscriptions ? Les paiements et les présences resteront consultables.')) {
      return
    }

    const res = await fetch(`/api/admin/students/${id}`, {
      method: 'DELETE',
      credentials: 'include',
    })

    if (res.ok) {
      fetchStudents()
    } else {
      alert("Impossible d’archiver le dossier.")
    }
  }

  const updateFinancial = async (studentId: number, patch: Partial<Pick<Student, 'financialStatus' | 'isLoginBlocked' | 'loginBlockedMessage'>>) => {
    const res = await fetch(`/api/admin/students/${studentId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(patch),
    })
    if (res.ok) {
      fetchStudents()
    } else {
      let msg = 'Impossible de mettre à jour l’état financier.'
      try {
        const data = await res.json()
        if (data?.error) msg = data.error
      } catch {
        // ignore
      }
      alert(msg)
    }
  }

  const openStudentDetail = async (id: number) => {
    setDetailStudent(null)
    setDetailSchedule(null)
    setDetailError(null)
    setDetailLoading(true)
    try {
      const res = await fetch(`/api/admin/students/${id}`, { credentials: 'include' })
      let data: { success?: boolean; error?: string; data?: { student: Student } }
      try {
        data = await res.json()
      } catch {
        setDetailError('Réponse invalide du serveur.')
        return
      }
      if (!res.ok) {
        setDetailError(data.error || 'Impossible de charger la fiche.')
        return
      }
      if (data.success && data.data?.student) {
        setDetailStudent(data.data.student)
        const scheduleRes = await fetch(`/api/admin/students/${id}/schedule`, { credentials: 'include' })
        const scheduleData = await scheduleRes.json().catch(() => null)
        setDetailSchedule({
          subjects: Array.isArray(scheduleData?.data?.subjects) ? scheduleData.data.subjects : [],
          slots: Array.isArray(scheduleData?.data?.slots) ? scheduleData.data.slots : [],
        })
      } else {
        setDetailError('Données invalides.')
      }
    } catch {
      setDetailError('Erreur réseau.')
    } finally {
      setDetailLoading(false)
    }
  }

  const closeStudentDetail = () => {
    setDetailStudent(null)
    setDetailSchedule(null)
    setDetailError(null)
    setDetailLoading(false)
  }

  const downloadStudentPdf = async (studentId: number, firstName: string, lastName: string) => {
    setPdfDownloadingId(studentId)
    try {
      const res = await fetch(`/api/admin/students/${studentId}/export-pdf`, { credentials: 'include' })
      if (!res.ok) {
        let msg = 'Impossible de télécharger le PDF.'
        try {
          const data = await res.json()
          if (data?.error) msg = data.error
        } catch {
          // ignore
        }
        alert(msg)
        return
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `fiche-${firstName}-${lastName}.pdf`.replace(/\s+/g, '-')
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch {
      alert('Erreur réseau lors du téléchargement.')
    } finally {
      setPdfDownloadingId(null)
    }
  }

  const content = (
    <>
      {/* Header + actions — maquette */}
      <PageHeader
        title="Gestion des Élèves"
        subtitle="Gérez les comptes élèves et leurs informations"
        actionCards={[
          {
            title: "Remplir les groupes (élèves inscrits)",
            description: "Importer et affecter automatiquement",
            icon: UserPlus,
            loading: autoAssignLoading,
            disabled: autoAssignLoading,
            onClick: async () => {
              setAutoAssignMessage(null)
              setAutoAssignLoading(true)
              try {
                const res = await fetch('/api/admin/students/auto-assign', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  credentials: 'include',
                  body: JSON.stringify({}),
                })
                const data = await res.json()
                if (data.success) {
                  setAutoAssignMessage({ type: 'success', text: data.data?.message ?? `${data.data?.assigned ?? 0} assigné(s).` })
                  fetchClasses()
                  fetchStudents(1)
                  setTimeout(() => setAutoAssignMessage(null), 5000)
                } else {
                  setAutoAssignMessage({ type: 'error', text: data.error ?? 'Erreur' })
                }
              } catch {
                setAutoAssignMessage({ type: 'error', text: 'Erreur réseau' })
              } finally {
                setAutoAssignLoading(false)
              }
            },
          },
          {
            title: "Générer des élèves",
            description: "Créer et générer en lot",
            icon: Users,
            onClick: () => setGenerateDialogOpen(true),
          },
          {
            title: "Nouvel élève",
            description: "Créer un compte élève",
            icon: Plus,
            variant: "primary",
            onClick: () => setIsCreateDialogOpen(true),
          },
        ]}
      />
      {autoAssignMessage && (
        <p className={`text-sm mb-4 ${autoAssignMessage.type === 'error' ? 'text-red-600' : 'text-blue-600'}`}>
          {autoAssignMessage.text}
        </p>
      )}

      {/* Dialog Générer des élèves — ancré en haut, champs toujours visibles */}
      {generateDialogOpen && (
        <div
          className="fixed inset-0 z-[10000] flex items-start justify-center bg-black/50 px-3 pt-[max(0.5rem,env(safe-area-inset-top))] sm:items-center sm:px-4 sm:pt-0"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setGenerateDialogOpen(false)
              setGenerateMessage(null)
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="generate-students-title"
            className="flex max-h-[min(92dvh,calc(100dvh-1rem))] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xl sm:max-h-[85vh]"
          >
            <div className="sticky top-0 z-10 shrink-0 border-b border-slate-100 bg-white px-4 pb-4 pt-3 sm:px-6 sm:pt-5">
              <div
                className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300 sm:hidden"
                aria-hidden="true"
              />
              <h3
                id="generate-students-title"
                className="flex items-center gap-2 text-base font-semibold text-slate-900 sm:text-lg"
              >
                <Users className="h-5 w-5 shrink-0 text-[#1E63E9]" aria-hidden="true" />
                Générer des élèves automatiquement
              </h3>
              <p className="mt-2 text-sm leading-5 text-slate-600">
                Crée des comptes élèves avec email{" "}
                <code className="rounded bg-slate-100 px-1 text-xs">etudiant.xxx@test.local</code> et mot de passe{" "}
                <code className="rounded bg-slate-100 px-1 text-xs">password123</code>, assignés au groupe choisi.
              </p>

              <div className="mt-4 space-y-3">
                <div>
                  <Label htmlFor="generate-class">Groupe</Label>
                  <select
                    id="generate-class"
                    value={generateClassId}
                    onChange={(e) => setGenerateClassId(e.target.value)}
                    className="mt-1 flex h-11 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="">Choisir un groupe</option>
                    {classesSchoolCycle
                      .filter((c) => (c.studentCount ?? 0) < (c.capacity ?? 30))
                      .map((c) => (
                        <option key={c.id} value={String(c.id)}>
                          {formatClasseOptionLabel(c)}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="generate-count">Nombre d&apos;élèves à créer (1–100)</Label>
                  <Input
                    id="generate-count"
                    type="number"
                    min={1}
                    max={100}
                    value={generateCount}
                    onChange={(e) =>
                      setGenerateCount(Math.min(100, Math.max(1, parseInt(e.target.value, 10) || 1)))
                    }
                    className="mt-1 h-11"
                  />
                  {generateClassId &&
                    (() => {
                      const c = classes.find((x) => String(x.id) === generateClassId)
                      const cap = c?.capacity ?? 30
                      const current = c?.studentCount ?? 0
                      const maxNew = Math.max(0, cap - current)
                      return (
                        maxNew < 100 && (
                          <p className="mt-1 text-xs text-slate-500">
                            Places restantes dans ce groupe : {maxNew}
                          </p>
                        )
                      )
                    })()}
                </div>
              </div>
            </div>

            {generateMessage ? (
              <div className="shrink-0 px-4 py-3 sm:px-6">
                <p
                  className={`text-sm ${generateMessage.type === "error" ? "text-red-600" : "text-blue-600"}`}
                  role="status"
                >
                  {generateMessage.text}
                </p>
              </div>
            ) : null}

            <div className="mt-auto flex shrink-0 justify-end gap-2 border-t border-slate-100 bg-white px-4 py-3 sm:px-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setGenerateDialogOpen(false)
                  setGenerateMessage(null)
                }}
              >
                Annuler
              </Button>
              <Button
                type="button"
                disabled={!generateClassId || generateLoading}
                onClick={async () => {
                  setGenerateMessage(null)
                  setGenerateLoading(true)
                  try {
                    const res = await fetch("/api/admin/students/generate", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      credentials: "include",
                      body: JSON.stringify({
                        classId: Number(generateClassId),
                        count: generateCount,
                      }),
                    })
                    const data = await res.json()
                    if (data.success) {
                      setGenerateMessage({
                        type: "success",
                        text:
                          data.data?.message ??
                          `${data.data?.created ?? 0} élève(s) créé(s).`,
                      })
                      fetchClasses()
                      fetchStudents(1)
                      setTimeout(() => {
                        setGenerateDialogOpen(false)
                        setGenerateMessage(null)
                      }, 2500)
                    } else {
                      setGenerateMessage({ type: "error", text: data.error ?? "Erreur" })
                    }
                  } catch {
                    setGenerateMessage({ type: "error", text: "Erreur réseau" })
                  } finally {
                    setGenerateLoading(false)
                  }
                }}
              >
                {generateLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                {generateLoading ? "Génération…" : "Générer"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Filtres — glassmorphism maquette */}
      <AdminFilterPanel
        onReset={() => {
          setSearch('')
          setFiliereFilter('all')
          setAnneeFilter('all')
          setClassFilter('all')
          setPage(1)
        }}
      >
        <AdminSearchInput value={search} onChange={(v) => { setSearch(v); setPage(1) }} />
        <AdminFilterField label="Niveau">
          <Select value={dossierStatus} onValueChange={v => { setDossierStatus(v); setPage(1) }}>
            <SelectTrigger aria-label="Statut du dossier"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="active">Dossiers actifs</SelectItem><SelectItem value="archived">Dossiers archivés</SelectItem></SelectContent>
          </Select>
          <Select value={filiereFilter || 'all'} onValueChange={(v) => {
            setFiliereFilter(v)
            setAnneeFilter('all')
            setPage(1)
          }}>
            <SelectTrigger className="admin-filter-select">
              <div className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-blue-600" />
                <SelectValue placeholder="Niveau" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les niveaux</SelectItem>
              {NIVEAUX.map((n) => (
                <SelectItem key={n} value={n}>{n}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </AdminFilterField>
        <AdminFilterField label="Année">
          <Select value={anneeFilter || 'all'} onValueChange={(v) => {
            setAnneeFilter(v)
            setPage(1)
          }}>
            <SelectTrigger className="admin-filter-select">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-blue-600" />
                <SelectValue placeholder={filiereFilter && filiereFilter !== 'all' ? 'Année (du niveau)' : 'Année'} />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes les années</SelectItem>
              {(filiereFilter && filiereFilter !== 'all' ? ANNEE_PAR_NIVEAU[filiereFilter as Niveau] : TOUTES_ANNEES).map((a) => (
                <SelectItem key={a} value={a}>{a}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </AdminFilterField>
        <AdminFilterField label="Groupe">
          <Select value={classFilter || 'all'} onValueChange={(v) => {
            setClassFilter(v)
            setPage(1)
          }}>
            <SelectTrigger className="admin-filter-select">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-blue-600" />
                <SelectValue placeholder="Groupe" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les groupes</SelectItem>
              {classesSchoolCycle.map((c) => (
                <SelectItem key={c.id} value={String(c.id)}>
                  {formatClasseOptionLabel(c)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </AdminFilterField>
      </AdminFilterPanel>

      {/* Liste élèves */}
      <Card className="admin-data-card border-0 shadow-none">
        <CardHeader>
          <CardTitle>Liste des élèves</CardTitle>
        </CardHeader>
        <CardContent>
          {listError && (
            <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-sm">
              {listError}
            </div>
          )}
          {isLoading ? (
            <div className="text-center py-8 text-slate-500">Chargement...</div>
          ) : students.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              {listError ? null : 'Aucun élève trouvé'}
            </div>
          ) : (
            <>
              {/* Mobile — cartes avec bouton Détail */}
              <div className="space-y-3 md:hidden">
                {students.map((student) => (
                  <div
                    key={student.id}
                    className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-slate-900">
                          {student.firstName} {student.lastName}
                        </p>
                        <p className="mt-0.5 truncate text-sm text-slate-600">{student.email}</p>
                      </div>
                      {student.hasPhoto ? (
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs text-blue-700">
                          <ImageIcon className="h-3.5 w-3.5" aria-hidden />
                          Photo
                        </span>
                      ) : null}
                    </div>
                    <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                      <div>
                        <dt className="text-slate-500">Niveau</dt>
                        <dd className="font-medium text-slate-800">{student.filiere || "—"}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Année</dt>
                        <dd className="font-medium text-slate-800">{student.annee || "—"}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Groupe</dt>
                        <dd className="font-medium text-slate-800">{student.classe?.name ?? "—"}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Paiement</dt>
                        <dd>
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${
                              (student.financialStatus ?? "PAID") === "PAID"
                                ? "bg-blue-50 text-blue-700"
                                : "bg-amber-50 text-amber-800"
                            }`}
                          >
                            {(student.financialStatus ?? "PAID") === "PAID" ? "Payé" : "Impayé"}
                          </span>
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Absences</dt>
                        <dd className="font-medium text-slate-800">{student.absenceCount ?? 0}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Inscrit le</dt>
                        <dd className="font-medium text-slate-800">
                          {new Date(student.createdAt).toLocaleDateString("fr-FR")}
                        </dd>
                      </div>
                    </dl>
                    <div className="mt-4 flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-10 flex-1 rounded-full border-blue-200 text-blue-700 hover:bg-blue-50"
                        onClick={() => openStudentDetail(student.id)}
                      >
                        Détail
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-10 flex-1 rounded-full border-slate-200 text-slate-700 hover:bg-slate-50"
                        disabled={pdfDownloadingId === student.id}
                        onClick={() =>
                          void downloadStudentPdf(student.id, student.firstName, student.lastName)
                        }
                      >
                        {pdfDownloadingId === student.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <>
                            <Download className="mr-1.5 h-4 w-4 shrink-0" />
                            Télécharger
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="admin-table-wrap hidden md:block">
                <table className="admin-table min-w-[70rem]">
                  <thead>
                    <tr>
                      <th>Nom</th>
                      <th>Photo</th>
                      <th>Email</th>
                      <th>Niveau</th>
                      <th>Année</th>
                      <th>Groupe</th>
                      <th>Paiement</th>
                      <th>Absences</th>
                      <th>Inscrit le</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((student) => (
                      <motion.tr
                        key={student.id}
                        role="button"
                        tabIndex={0}
                        className="cursor-pointer"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        onClick={() => openStudentDetail(student.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            openStudentDetail(student.id)
                          }
                        }}
                      >
                        <td className="whitespace-nowrap">
                          <div className="font-medium text-slate-900 whitespace-nowrap">
                            {student.firstName} {student.lastName}
                          </div>
                        </td>
                        <td>
                          {student.hasPhoto ? (
                            <span className="inline-flex items-center gap-1 text-blue-700">
                              <ImageIcon className="w-4 h-4" aria-hidden />
                              Oui
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="portal-td-clip" title={student.email || undefined}>
                          {student.email?.trim() ? student.email : "—"}
                        </td>
                        <td className="whitespace-nowrap">{student.filiere?.trim() ? student.filiere : "—"}</td>
                        <td className="whitespace-nowrap">{student.annee?.trim() ? student.annee : "—"}</td>
                        <td className="whitespace-nowrap">{student.classe?.name ?? '—'}</td>
                        <td>
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`admin-table-badge ${
                                (student.financialStatus ?? 'PAID') === 'PAID'
                                  ? 'admin-table-badge--info'
                                  : 'admin-table-badge--warning'
                              }`}
                            >
                              {(student.financialStatus ?? 'PAID') === 'PAID' ? 'Payé' : 'Impayé'}
                            </span>
                            {(student.isLoginBlocked ?? false) && (
                              <span className="admin-table-badge admin-table-badge--danger">
                                Bloqué
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          {(student.absenceCount ?? 0) === 0 ? (
                            <span className="text-slate-500">0</span>
                          ) : (
                            <span>
                              <span className="text-slate-700">{student.absenceCount}</span>
                              {(student.absenceUnjustifiedCount ?? 0) > 0 && (
                                <span className="text-red-600 ml-1">
                                  ({student.absenceUnjustifiedCount} non just.)
                                </span>
                              )}
                            </span>
                          )}
                        </td>
                        <td className="text-slate-500">
                          {new Date(student.createdAt).toLocaleDateString('fr-FR')}
                        </td>
                        <td className="admin-table-actions" onClick={(e) => e.stopPropagation()}>
                          <div className="admin-table-actions-row flex-nowrap justify-end">
                            {(student.financialStatus ?? 'PAID') === 'PAID' ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => updateFinancial(student.id, { financialStatus: 'UNPAID' })}
                              >
                                Marquer impayé
                              </Button>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => updateFinancial(student.id, { financialStatus: 'PAID', isLoginBlocked: false, loginBlockedMessage: null })}
                              >
                                Marquer payé
                              </Button>
                            )}
                            {(student.isLoginBlocked ?? false) ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => updateFinancial(student.id, { isLoginBlocked: false, loginBlockedMessage: null })}
                              >
                                Autoriser
                              </Button>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  const defaultMsg = "Vous devez régler votre état financier pour accéder au portail."
                                  const msg = window.prompt("Message de blocage (visible à la connexion)", defaultMsg)
                                  if (msg === null) return
                                  updateFinancial(student.id, { isLoginBlocked: true, loginBlockedMessage: msg.trim() || defaultMsg })
                                }}
                              >
                                Bloquer
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setEditingStudent(student)}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Archiver le dossier" title="Archiver le dossier" disabled={dossierStatus === "archived"} onClick={() => handleDelete(student.id)}
                            >
                              <Archive className="w-4 h-4 text-red-600" />
                            </Button>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="admin-table-footer mt-4">
                  <div className="text-sm text-slate-600">
                    Page {page} sur {totalPages}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                    >
                      Précédent
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                    >
                      Suivant
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Fiche élève (clic sur une ligne) */}
      {(detailLoading || detailError || detailStudent) && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
          onClick={closeStudentDetail}
          role="presentation"
        >
          <div
            className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-3 top-3"
              onClick={closeStudentDetail}
              aria-label="Fermer"
            >
              <X className="w-4 h-4" />
            </Button>
            <h3 className="text-lg font-semibold text-slate-900 pr-10 mb-1">Fiche élève</h3>
            <p className="text-xs text-slate-500 mb-4">Informations du dossier et du compte</p>
            {detailLoading && (
              <div className="flex items-center gap-2 text-slate-600 py-8 justify-center">
                <Loader2 className="w-5 h-5 animate-spin" />
                Chargement…
              </div>
            )}
            {!detailLoading && detailError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{detailError}</div>
            )}
            {!detailLoading && detailStudent && (
              <div className="space-y-4 text-sm">
                {detailStudent.photoUrl ? (
                  <div className="flex flex-col items-center gap-2 py-1">
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide w-full text-center">Photo</p>
                    <img
                      src={detailStudent.photoUrl}
                      alt={`${detailStudent.firstName} ${detailStudent.lastName}`}
                      className="h-40 w-40 rounded-xl border border-slate-200 object-cover bg-slate-50 shadow-sm"
                    />
                  </div>
                ) : null}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Identité</p>
                    <p className="text-slate-900 font-medium">
                      {detailStudent.firstName} {detailStudent.lastName}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Email</p>
                    <p className="text-slate-800 break-all">{detailStudent.email}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Nom du père</p>
                    <p className="text-slate-800">{detailStudent.fatherName?.trim() || '—'}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Nom de la mère</p>
                    <p className="text-slate-800">{detailStudent.motherName?.trim() || '—'}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Immatriculation</p>
                    <p className="text-slate-800">{detailStudent.registrationNumber?.trim() || '—'}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">CIN</p>
                    <p className="text-slate-800">{detailStudent.cin?.trim() || '—'}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Date de naissance</p>
                    <p className="text-slate-800">{formatDateFr(detailStudent.dateOfBirth)}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Lieu de naissance</p>
                    <p className="text-slate-800">{detailStudent.placeOfBirth?.trim() || '—'}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Téléphone</p>
                    <p className="text-slate-800">{detailStudent.phone?.trim() || '—'}</p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Adresse</p>
                    <p className="text-slate-800 whitespace-pre-wrap">{detailStudent.address?.trim() || '—'}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Code postal</p>
                    <p className="text-slate-800">{detailStudent.postalCode?.trim() || '—'}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Ville</p>
                    <p className="text-slate-800">{detailStudent.city?.trim() || '—'}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Tuteur (lien)</p>
                    <p className="text-slate-800">{detailStudent.tutorRelation?.trim() || '—'}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Tuteur (nom)</p>
                    <p className="text-slate-800">{detailStudent.tutorFullName?.trim() || '—'}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Tuteur (téléphone)</p>
                    <p className="text-slate-800">{detailStudent.tutorPhone?.trim() || '—'}</p>
                  </div>
                </div>
                <div className="border-t border-slate-200 pt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Niveau / Année</p>
                    <p className="text-slate-800">
                      {detailStudent.filiere} · {detailStudent.annee}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Groupe de cours</p>
                    <p className="text-slate-800">{detailStudent.classe?.name ?? '—'}</p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Matières inscrites</p>
                    <p className="text-slate-800">
                      {detailSchedule?.subjects.length ? detailSchedule.subjects.join(' · ') : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Paiement</p>
                    <p className="text-slate-800">
                      {(detailStudent.financialStatus ?? 'PAID') === 'PAID' ? 'Payé' : 'Impayé'}
                      {(detailStudent.isLoginBlocked ?? false) ? ' · accès bloqué' : ''}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Absences</p>
                    <p className="text-slate-800">
                      {detailStudent._count?.classAbsences ?? 0} au total
                      {(detailStudent.absenceUnjustifiedCount ?? 0) > 0 && (
                        <span className="text-red-600">
                          {' '}
                          ({detailStudent.absenceUnjustifiedCount} non justifiée(s))
                        </span>
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">2FA</p>
                    <p className="text-slate-800">{detailStudent.twoFactorEnabled ? 'Activée' : 'Non activée'}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Inscrit le</p>
                    <p className="text-slate-800">{formatDateFr(detailStudent.createdAt)}</p>
                  </div>
                </div>
                <div className="border-t border-slate-200 pt-3">
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">Emploi du temps</p>
                  {detailSchedule == null ? (
                    <p className="text-sm text-slate-500">Chargement de l&apos;emploi du temps…</p>
                  ) : detailSchedule.slots.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      {detailSchedule.subjects.length > 0
                        ? "Aucun créneau publié pour ces matières."
                        : "Inscrivez l'élève à une matière pour afficher son emploi du temps."}
                    </p>
                  ) : (
                    <ul className="space-y-1.5">
                      {detailSchedule.slots.map((slot) => (
                        <li key={slot.id} className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2">
                          <span className="font-medium text-slate-900">{slot.subject}</span>
                          <span className="text-slate-600">
                            {["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"][slot.dayOfWeek] ?? "Jour"}{" "}
                            {slot.startTime}–{slot.endTime}
                            {slot.room ? ` · ${slot.room}` : ""}
                            {slot.className ? ` · ${slot.className}` : ""}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                {detailStudent.loginBlockedMessage?.trim() && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900 text-xs">
                    <span className="font-medium">Message de blocage : </span>
                    {detailStudent.loginBlockedMessage}
                  </div>
                )}
                <div className="border-t border-slate-200 pt-3">
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">Compte parent</p>
                  {detailStudent.parent ? (
                    <p className="text-slate-800">
                      {detailStudent.parent.email}
                      {(detailStudent.parent.firstName || detailStudent.parent.lastName) &&
                        ` · ${[detailStudent.parent.firstName, detailStudent.parent.lastName].filter(Boolean).join(' ')}`}
                    </p>
                  ) : (
                    <p className="text-slate-500">Aucun parent lié</p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={pdfDownloadingId === detailStudent.id}
                    onClick={() =>
                      void downloadStudentPdf(
                        detailStudent.id,
                        detailStudent.firstName,
                        detailStudent.lastName
                      )
                    }
                  >
                    {pdfDownloadingId === detailStudent.id ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4 mr-2" />
                    )}
                    Télécharger PDF
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      const fromList = students.find((s) => s.id === detailStudent.id)
                      setEditingStudent({ ...(fromList ?? detailStudent), ...detailStudent })
                      closeStudentDetail()
                    }}
                  >
                    <Edit className="w-4 h-4 mr-2" />
                    Modifier la fiche
                  </Button>
                  <Button type="button" variant="outline" onClick={closeStudentDetail}>
                    Fermer
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create/Edit Dialog */}
      <StudentDialog
        open={isCreateDialogOpen || editingStudent !== null}
        onClose={() => {
          setIsCreateDialogOpen(false)
          setEditingStudent(null)
        }}
        student={editingStudent}
        classes={classesForStudentForm}
        onRefreshClasses={fetchClasses}
        onSuccess={(isCreate) => {
          setIsCreateDialogOpen(false)
          setEditingStudent(null)
          fetchClasses()
          if (isCreate) {
            setPage(1)
            fetchStudents(1)
          } else {
            fetchStudents()
          }
        }}
      />
    </>
  )

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-slate-600">Chargement...</div>
      </div>
    )
  }

  return <>{content}</>
}

function StudentDialog({
  open,
  onClose,
  student,
  classes,
  onRefreshClasses,
  onSuccess,
}: {
  open: boolean
  onClose: () => void
  student: Student | null
  classes: Classe[]
  onRefreshClasses: () => void
  onSuccess: (isCreate?: boolean) => void
}) {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    fatherName: '',
    motherName: '',
    registrationNumber: '',
    cin: '',
    phone: '',
    address: '',
    postalCode: '',
    city: '',
    tutorFullName: '',
    tutorPhone: '',
    tutorRelation: '',
    dateOfBirth: '',
    placeOfBirth: '',
    filiere: '',
    annee: '',
    classId: '' as string,
    parentEmail: '',
    parentPassword: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const dialogRef = useRef<HTMLDialogElement>(null)
  const photoInputRef = useRef<HTMLInputElement>(null)
  const [photoDraft, setPhotoDraft] = useState<string | null>(null)
  const [removePhoto, setRemovePhoto] = useState(false)

  useEffect(() => {
    if (!open) return
    setPhotoDraft(null)
    setRemovePhoto(false)
    if (photoInputRef.current) photoInputRef.current.value = ''
  }, [open, student?.id])

  const classesForGroupSelect = useMemo(() => {
    if (formData.filiere && formData.annee) {
      const m = classes.filter((c) => c.filiere === formData.filiere && c.annee === formData.annee)
      if (m.length > 0) return m
    }
    return classes
  }, [classes, formData.filiere, formData.annee])

  useEffect(() => {
    const d = dialogRef.current
    if (!d) return
    if (open) {
      const id = requestAnimationFrame(() => d.showModal())
      return () => cancelAnimationFrame(id)
    }
    d.close()
  }, [open])

  useEffect(() => {
    if (student) {
      const filiereOk = NIVEAUX.includes(student.filiere as Niveau) ? student.filiere : ''
      const anneeOk =
        filiereOk && ANNEE_PAR_NIVEAU[filiereOk as Niveau]?.includes(student.annee) ? student.annee : ''
      setFormData({
        firstName: student.firstName,
        lastName: student.lastName,
        email: student.email,
        password: '',
        fatherName: student.fatherName ?? '',
        motherName: student.motherName ?? '',
        registrationNumber: student.registrationNumber ?? '',
        cin: student.cin ?? '',
        phone: student.phone ?? '',
        address: student.address ?? '',
        postalCode: student.postalCode ?? '',
        city: student.city ?? '',
        tutorFullName: student.tutorFullName ?? '',
        tutorPhone: student.tutorPhone ?? '',
        tutorRelation: student.tutorRelation ?? '',
        dateOfBirth: dateInputValue(student.dateOfBirth),
        placeOfBirth: student.placeOfBirth ?? '',
        filiere: filiereOk,
        annee: anneeOk,
        classId: student.classId != null ? String(student.classId) : '',
        parentEmail: '',
        parentPassword: '',
      })
    } else {
      setFormData({
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        fatherName: '',
        motherName: '',
        registrationNumber: '',
        cin: '',
        phone: '',
        address: '',
        postalCode: '',
        city: '',
        tutorFullName: '',
        tutorPhone: '',
        tutorRelation: '',
        dateOfBirth: '',
        placeOfBirth: '',
        filiere: '',
        annee: '',
        classId: '',
        parentEmail: '',
        parentPassword: '',
      })
    }
    setError('')
    setFieldErrors({})
  }, [student, open])

  // Remplissage automatique de la classe selon filière + année (première classe avec place)
  useEffect(() => {
    if (!formData.filiere || !formData.annee || classes.length === 0) return
    if (formData.classId) {
      const current = classes.find((c) => String(c.id) === formData.classId)
      if (current?.filiere === formData.filiere && current?.annee === formData.annee) return
    }
    const match = classes.find(
      (c) =>
        c.filiere === formData.filiere &&
        c.annee === formData.annee &&
        (c.studentCount ?? 0) < (c.capacity ?? 30)
    )
    setFormData((prev) => ({
      ...prev,
      classId: match ? String(match.id) : '',
    }))
  }, [formData.filiere, formData.annee, formData.classId, classes])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError('')
    setFieldErrors({})

    try {
      const url = student
        ? `/api/admin/students/${student.id}`
        : '/api/admin/students'
      const method = student ? 'PATCH' : 'POST'

      const body: Record<string, unknown> = { ...formData }
      // Ne pas envoyer de mot de passe vide en modification (optionnel)
      if (student && !formData.password) {
        delete body.password
      }
      body.fatherName = formData.fatherName.trim() || null
      body.motherName = formData.motherName.trim() || null
      body.registrationNumber = formData.registrationNumber.trim() || null
      body.cin = formData.cin.trim() || null
      body.phone = formData.phone.trim() || null
      body.address = formData.address.trim() || null
      body.postalCode = formData.postalCode.trim() || null
      body.city = formData.city.trim() || null
      body.tutorFullName = formData.tutorFullName.trim() || null
      body.tutorPhone = formData.tutorPhone.trim() || null
      body.tutorRelation = formData.tutorRelation.trim() || null
      body.dateOfBirth = formData.dateOfBirth.trim() ? formData.dateOfBirth.trim() : null
      body.placeOfBirth = formData.placeOfBirth.trim() || null
      body.classId = formData.classId ? parseInt(formData.classId, 10) : null
      // En création : toujours envoyer les champs parent (chaînes vides si non remplis)
      if (!student) {
        body.parentEmail = (formData.parentEmail ?? '').trim()
        body.parentPassword = formData.parentPassword ?? ''
      }
      if (photoDraft) {
        body.photoDataUrl = photoDraft
      }
      if (student && removePhoto && !photoDraft) {
        body.photoClear = true
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body),
      })

      let data: { success?: boolean; error?: string; fields?: Record<string, string[]> }
      try {
        data = await res.json()
      } catch {
        setError('Réponse invalide du serveur. Vérifiez que l\'application et la base de données fonctionnent.')
        return
      } finally {
        setIsSubmitting(false)
      }

      if (!res.ok) {
        setError(data.error || 'Erreur lors de la sauvegarde')
        if (data.fields && typeof data.fields === 'object') {
          setFieldErrors(data.fields)
        }
        return
      }

      onSuccess(!student)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: ".student-dialog::backdrop { background: rgba(0,0,0,0.5); } .student-dialog { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); margin: 0; }" }} />
      <dialog
        ref={dialogRef}
        onClose={onClose}
        className="student-dialog w-[min(32rem,calc(100vw-2rem))] max-h-[85vh] overflow-y-auto rounded-lg border border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {student ? 'Modifier l\'élève' : 'Nouvel élève'}
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              {student ? 'Modifiez les informations' : 'Remplissez le formulaire pour créer un nouvel élève'}
            </p>
          </div>
          <Button type="button" variant="ghost" size="icon" className="shrink-0" onClick={onClose} aria-label="Fermer">
            <X className="w-4 h-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm space-y-1">
              <p>{error}</p>
              {Object.keys(fieldErrors).length > 0 && (
                <ul className="list-disc list-inside mt-2">
                  {Object.entries(fieldErrors).flatMap(([field, messages]) =>
                    messages.map((msg) => (
                      <li key={`${field}-${msg}`}>{msg}</li>
                    ))
                  )}
                </ul>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="firstName">Prénom</Label>
              <Input
                id="firstName"
                value={formData.firstName}
                onChange={(e) =>
                  setFormData({ ...formData, firstName: e.target.value })
                }
                required
              />
            </div>
            <div>
              <Label htmlFor="lastName">Nom</Label>
              <Input
                id="lastName"
                value={formData.lastName}
                onChange={(e) =>
                  setFormData({ ...formData, lastName: e.target.value })
                }
                required
              />
            </div>
          </div>

          <div className="space-y-2 rounded-lg border border-slate-100 bg-slate-50/50 p-3">
            <Label htmlFor="student-photo">Photo (optionnel)</Label>
            {(photoDraft || (student?.photoUrl && !removePhoto)) ? (
              <img
                src={photoDraft ?? student?.photoUrl ?? ''}
                alt=""
                className="h-28 w-28 rounded-lg border border-slate-200 object-cover bg-white"
              />
            ) : null}
            <input
              id="student-photo"
              ref={photoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
              className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-200 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-slate-800 hover:file:bg-slate-300"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (!f) return
                setRemovePhoto(false)
                setError('')
                if (f.size > 2 * 1024 * 1024) {
                  setError('Image trop volumineuse (maximum 2 Mo avant envoi).')
                  e.target.value = ''
                  return
                }
                const fr = new FileReader()
                fr.onload = () => {
                  if (typeof fr.result === 'string') setPhotoDraft(fr.result)
                }
                fr.readAsDataURL(f)
              }}
            />
            {(photoDraft || (student?.photoUrl && !removePhoto)) ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setPhotoDraft(null)
                  setRemovePhoto(true)
                  if (photoInputRef.current) photoInputRef.current.value = ''
                }}
              >
                Retirer la photo
              </Button>
            ) : null}
            <p className="text-xs text-slate-500">JPEG, PNG ou WebP. Taille recommandée : moins de 1,5 Mo.</p>
          </div>

          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="fatherName">Nom du père</Label>
              <Input
                id="fatherName"
                value={formData.fatherName}
                onChange={(e) => setFormData({ ...formData, fatherName: e.target.value })}
                placeholder="Optionnel"
              />
            </div>
            <div>
              <Label htmlFor="motherName">Nom de la mère</Label>
              <Input
                id="motherName"
                value={formData.motherName}
                onChange={(e) => setFormData({ ...formData, motherName: e.target.value })}
                placeholder="Optionnel"
              />
            </div>
            <div>
              <Label htmlFor="dateOfBirth">Date de naissance</Label>
              <Input
                id="dateOfBirth"
                type="date"
                value={formData.dateOfBirth}
                onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="placeOfBirth">Lieu de naissance</Label>
              <Input
                id="placeOfBirth"
                value={formData.placeOfBirth}
                onChange={(e) => setFormData({ ...formData, placeOfBirth: e.target.value })}
                placeholder="Ville, pays…"
              />
            </div>
            <div>
              <Label htmlFor="phone">Téléphone</Label>
              <Input
                id="phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+212…"
              />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="address">Adresse</Label>
              <Input
                id="address"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="Rue, quartier…"
              />
            </div>
            <div>
              <Label htmlFor="registrationNumber">N° immatriculation</Label>
              <Input
                id="registrationNumber"
                value={formData.registrationNumber}
                onChange={(e) => setFormData({ ...formData, registrationNumber: e.target.value })}
                placeholder="Optionnel"
              />
            </div>
            <div>
              <Label htmlFor="cin">CIN</Label>
              <Input
                id="cin"
                value={formData.cin}
                onChange={(e) => setFormData({ ...formData, cin: e.target.value })}
                placeholder="Facultatif (ex. dossier Bac)"
              />
            </div>
            <div>
              <Label htmlFor="postalCode">Code postal</Label>
              <Input
                id="postalCode"
                value={formData.postalCode}
                onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                placeholder="Optionnel"
              />
            </div>
            <div>
              <Label htmlFor="city">Ville</Label>
              <Input
                id="city"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                placeholder="Optionnel"
              />
            </div>
            <div>
              <Label htmlFor="tutorRelation">Tuteur — lien avec l&apos;élève</Label>
              <select
                id="tutorRelation"
                value={formData.tutorRelation || '_none'}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    tutorRelation: e.target.value === '_none' ? '' : e.target.value,
                  })
                }
                className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-blue-500/20"
              >
                <option value="_none">Non précisé</option>
                <option value="Père">Père</option>
                <option value="Mère">Mère</option>
                <option value="Tuteur légal">Tuteur légal</option>
                <option value="Autre personne">Autre personne</option>
              </select>
            </div>
            <div>
              <Label htmlFor="tutorFullName">Tuteur — nom complet</Label>
              <Input
                id="tutorFullName"
                value={formData.tutorFullName}
                onChange={(e) => setFormData({ ...formData, tutorFullName: e.target.value })}
                placeholder="Si différent du parent portail"
              />
            </div>
            <div>
              <Label htmlFor="tutorPhone">Tuteur — téléphone</Label>
              <Input
                id="tutorPhone"
                type="tel"
                value={formData.tutorPhone}
                onChange={(e) => setFormData({ ...formData, tutorPhone: e.target.value })}
                placeholder="Optionnel"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="password">
              Mot de passe {student && '(laisser vide pour ne pas modifier)'}
            </Label>
            <Input
              id="password"
              type="password"
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              required={!student}
              minLength={8}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Niveau (cycle)</Label>
              <select
                value={formData.filiere || '_placeholder'}
                onChange={(e) => {
                  const f = e.target.value === '_placeholder' ? '' : e.target.value
                  const nextAnnee = f && formData.annee && ANNEE_PAR_NIVEAU[f as Niveau]?.includes(formData.annee) ? formData.annee : ''
                  setFormData({ ...formData, filiere: f, annee: nextAnnee })
                }}
                required
                className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-blue-500/20"
              >
                <option value="_placeholder">Choisir un niveau</option>
                {NIVEAUX.map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>
            <div>
              <Label>Année</Label>
              <select
                value={formData.annee || '_placeholder'}
                onChange={(e) =>
                  setFormData({ ...formData, annee: e.target.value === '_placeholder' ? '' : e.target.value })
                }
                required
                disabled={!formData.filiere}
                className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-blue-500/20 disabled:opacity-60"
              >
                <option value="_placeholder">{formData.filiere ? 'Choisir une année' : 'Choisir un niveau d\'abord'}</option>
                {(formData.filiere ? ANNEE_PAR_NIVEAU[formData.filiere as Niveau] : []).map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>
          </div>
          <p className="text-xs text-slate-500 -mt-2">
            Uniquement Primaire, Collège et Lycée (baccalauréat marocain). Pas d’anciennes filières type « génie ».
          </p>

          <div>
            <Label>Groupe de cours (optionnel)</Label>
            <p className="text-xs text-slate-500 mb-1.5">
              Affectation à un groupe existant (page Groupes de cours). Seuls les groupes rattachés à un cycle officiel apparaissent.
            </p>
            <select
              value={formData.classId || '_none'}
              onChange={(e) =>
                setFormData({ ...formData, classId: e.target.value === '_none' ? '' : e.target.value })
              }
              className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-blue-500/20"
            >
              <option value="_none">Aucun groupe (niveau + année seuls, sans regroupement)</option>
              {classesForGroupSelect.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {formatClasseOptionLabel(c)}
                </option>
              ))}
            </select>
          </div>

          {!student && (
            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 space-y-2">
              <p className="text-sm font-medium text-slate-700">Compte parent (optionnel)</p>
              <p className="text-xs text-slate-500">Créez un accès parent pour consulter l&apos;emploi du temps et les messages du groupe.</p>
              <div>
                <Label htmlFor="parentEmail">Email du parent (login)</Label>
                <Input
                  id="parentEmail"
                  type="email"
                  value={formData.parentEmail}
                  onChange={(e) => setFormData({ ...formData, parentEmail: e.target.value })}
                  placeholder="parent@exemple.com"
                />
              </div>
              <div>
                <Label htmlFor="parentPassword">Mot de passe parent (min. 6 caractères)</Label>
                <Input
                  id="parentPassword"
                  type="password"
                  value={formData.parentPassword}
                  onChange={(e) => setFormData({ ...formData, parentPassword: e.target.value })}
                  placeholder="••••••••"
                  minLength={6}
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Enregistrement...' : 'Enregistrer'}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  )
}

