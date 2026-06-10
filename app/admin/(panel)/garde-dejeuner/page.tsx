/**
 * Admin — Garde Déjeuner (inscriptions + paiements, web & mobile)
 */

"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  Loader2,
  Plus,
  Pencil,
  Trash2,
  UserX,
  Sandwich,
  Wallet,
  X,
  Users,
  CalendarDays,
  CheckCircle2,
  AlertCircle,
} from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent } from "@/frontend/components/ui/card"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"
import { Switch } from "@/frontend/components/ui/switch"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/frontend/components/ui/dialog"
import {
  PageHeader,
  AdminFilterPanel,
  AdminFilterField,
  AdminSearchInput,
} from "@/frontend/components/admin-ui"
import { formatDh, defaultYearMonth } from "@/lib/garde-dejeuner/utils"
import { GARDE_DEJEUNER_STATUS_LABEL } from "@/lib/garde-dejeuner/constants"

type ClassOption = { id: number; name: string }

type EnrollmentRow = {
  id: number
  studentId: number
  startDate: string
  monthlyFee: string
  active: boolean
  createdAt: string
  student: {
    id: number
    firstName: string
    lastName: string
    email: string
    filiere: string
    annee: string
    classe: ClassOption | null
  }
  payment: {
    yearMonth: string
    paid: string
    unpaid: string
    owed: string
  }
}

type StudentHit = {
  id: number
  firstName: string
  lastName: string
  email: string
  classe: ClassOption | null
}

type FilterStatus = "all" | "active" | "inactive"

const STATUS_FILTERS: { value: FilterStatus; label: string }[] = [
  { value: "all", label: "Tous" },
  { value: "active", label: "Actifs" },
  { value: "inactive", label: "Inactifs" },
]

function todayIso(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

function formatYearMonthLabel(ym: string): string {
  const [y, m] = ym.split("-")
  const d = new Date(Number(y), Number(m) - 1, 1)
  if (Number.isNaN(d.getTime())) return ym
  return d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })
}

function studentInitials(first: string, last: string): string {
  return `${first.charAt(0) || ""}${last.charAt(0) || ""}`.toUpperCase() || "?"
}

export default function AdminGardeDejeunerPage() {
  const [yearMonth, setYearMonth] = useState(defaultYearMonth)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<FilterStatus>("all")
  const [classFilter, setClassFilter] = useState<string>("")
  const [items, setItems] = useState<EnrollmentRow[]>([])
  const [classes, setClasses] = useState<ClassOption[]>([])
  const [summary, setSummary] = useState({ totalPaid: "0", totalUnpaid: "0", enrolledCount: 0, activeCount: 0 })
  const [defaultFee, setDefaultFee] = useState(300)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const [addOpen, setAddOpen] = useState(false)
  const addDialogRef = useRef<HTMLDialogElement>(null)
  const [editRow, setEditRow] = useState<EnrollmentRow | null>(null)
  const [payRow, setPayRow] = useState<EnrollmentRow | null>(null)

  const [studentSearch, setStudentSearch] = useState("")
  const [studentHits, setStudentHits] = useState<StudentHit[]>([])
  const [pickStudentId, setPickStudentId] = useState<number | null>(null)

  const [formStartDate, setFormStartDate] = useState(todayIso())
  const [formFee, setFormFee] = useState("300")
  const [formActive, setFormActive] = useState(true)
  const [payAmount, setPayAmount] = useState("")

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({ yearMonth, status: statusFilter })
      if (search.trim()) params.set("q", search.trim())
      if (classFilter) params.set("classId", classFilter)

      const [listRes, tariffRes] = await Promise.all([
        fetch(`/api/admin/garde-dejeuner?${params}`, { credentials: "include" }),
        fetch("/api/admin/garde-dejeuner/tariffs", { credentials: "include" }),
      ])

      const listJson = await listRes.json()
      if (!listRes.ok) {
        setError(listJson?.error ?? "Chargement impossible")
        setItems([])
        return
      }
      if (listJson.success && listJson.data) {
        setItems(listJson.data.items ?? [])
        setClasses(listJson.data.classes ?? [])
        setSummary(listJson.data.summary ?? { totalPaid: "0", totalUnpaid: "0", enrolledCount: 0, activeCount: 0 })
      }

      const tariffJson = await tariffRes.json()
      if (tariffRes.ok && tariffJson.success) {
        const fee = tariffJson.data?.defaultMonthlyFee ?? 300
        setDefaultFee(fee)
      }
    } catch {
      setError("Erreur réseau")
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [yearMonth, search, statusFilter, classFilter])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    const d = addDialogRef.current
    if (!d) return
    if (addOpen) {
      d.showModal()
      d.scrollIntoView({ block: "center" })
    } else {
      d.close()
    }
  }, [addOpen])

  useEffect(() => {
    if (studentSearch.trim().length < 2) {
      setStudentHits([])
      return
    }
    const t = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/admin/students?q=${encodeURIComponent(studentSearch.trim())}&pageSize=30`,
          { credentials: "include" }
        )
        const json = await res.json()
        if (res.ok && json.success) {
          const hits = (json.data?.items ?? json.data?.students ?? []).map(
            (s: {
              id: number
              firstName: string
              lastName: string
              email: string
              classe?: ClassOption | null
            }) => ({
              id: s.id,
              firstName: s.firstName,
              lastName: s.lastName,
              email: s.email,
              classe: s.classe ?? null,
            })
          )
          setStudentHits(hits)
        }
      } catch {
        setStudentHits([])
      }
    }, 300)
    return () => clearTimeout(t)
  }, [studentSearch])

  const resetFilters = () => {
    setSearch("")
    setStatusFilter("all")
    setClassFilter("")
  }

  const openAdd = () => {
    setFormStartDate(todayIso())
    setFormFee(String(defaultFee))
    setFormActive(true)
    setStudentSearch("")
    setStudentHits([])
    setPickStudentId(null)
    setAddOpen(true)
  }

  const openEdit = (row: EnrollmentRow) => {
    setEditRow(row)
    setFormStartDate(row.startDate)
    setFormFee(row.monthlyFee.replace(",", "."))
    setFormActive(row.active)
  }

  const openPay = (row: EnrollmentRow) => {
    setPayRow(row)
    const unpaid = parseFloat(row.payment.unpaid.replace(",", "."))
    setPayAmount(Number.isFinite(unpaid) && unpaid > 0 ? String(unpaid) : row.monthlyFee.replace(",", "."))
  }

  const createEnrollment = async () => {
    if (!pickStudentId) return
    const fee = parseFloat(formFee.replace(",", "."))
    if (!Number.isFinite(fee) || fee < 0) return

    setSaving(true)
    setMessage(null)
    try {
      const res = await fetch("/api/admin/garde-dejeuner", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: pickStudentId,
          startDate: formStartDate,
          monthlyFee: fee,
          active: formActive,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        setMessage(json?.error ?? "Inscription impossible")
        return
      }
      setAddOpen(false)
      setMessage("Élève inscrit avec succès.")
      await load()
    } catch {
      setMessage("Erreur réseau")
    } finally {
      setSaving(false)
    }
  }

  const saveEdit = async () => {
    if (!editRow) return
    const fee = parseFloat(formFee.replace(",", "."))
    if (!Number.isFinite(fee) || fee < 0) return

    setSaving(true)
    setMessage(null)
    try {
      const res = await fetch(`/api/admin/garde-dejeuner/${editRow.id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startDate: formStartDate,
          monthlyFee: fee,
          active: formActive,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        setMessage(json?.error ?? "Modification impossible")
        return
      }
      setEditRow(null)
      setMessage("Inscription mise à jour.")
      await load()
    } catch {
      setMessage("Erreur réseau")
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (row: EnrollmentRow) => {
    setSaving(true)
    try {
      await fetch(`/api/admin/garde-dejeuner/${row.id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !row.active }),
      })
      await load()
    } finally {
      setSaving(false)
    }
  }

  const deleteEnrollment = async (row: EnrollmentRow) => {
    if (!confirm(`Supprimer l'inscription de ${row.student.firstName} ${row.student.lastName} ?`)) return
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/garde-dejeuner/${row.id}`, {
        method: "DELETE",
        credentials: "include",
      })
      if (res.ok) {
        setMessage("Inscription supprimée.")
        await load()
      }
    } finally {
      setSaving(false)
    }
  }

  const recordPayment = async () => {
    if (!payRow) return
    const amount = parseFloat(payAmount.replace(",", "."))
    if (!Number.isFinite(amount) || amount <= 0) return

    setSaving(true)
    setMessage(null)
    try {
      const res = await fetch("/api/admin/garde-dejeuner/payments", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: payRow.studentId,
          yearMonth,
          amount,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        setMessage(json?.error ?? "Paiement impossible")
        return
      }
      setPayRow(null)
      setMessage("Paiement enregistré.")
      await load()
    } catch {
      setMessage("Erreur réseau")
    } finally {
      setSaving(false)
    }
  }

  const paidTotal = useMemo(() => formatDh(parseFloat(summary.totalPaid)), [summary.totalPaid])
  const unpaidTotal = useMemo(() => formatDh(parseFloat(summary.totalUnpaid)), [summary.totalUnpaid])

  return (
    <div className="relative space-y-6 pb-24 sm:pb-8">
      <style
        dangerouslySetInnerHTML={{
          __html:
            ".garde-dejeuner-add-dialog::backdrop { background: rgba(0,0,0,0.5); } .garde-dejeuner-add-dialog { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); margin: 0; z-index: 10001; }",
        }}
      />
      <PageHeader
        title={
          <span className="inline-flex items-center gap-3">
            <span className="portal-section-leading-icon flex h-11 w-11 shrink-0 items-center justify-center sm:h-12 sm:w-12">
              <Sandwich className="h-6 w-6 text-blue-600" aria-hidden />
            </span>
            <span>Garde Déjeuner</span>
          </span>
        }
        subtitle="Surveillance et encadrement pendant la pause de midi — repas apporté de la maison, tarif mensuel par élève."
        actions={
          <Button
            type="button"
            onClick={openAdd}
            className="admin-btn-primary hidden h-11 sm:inline-flex sm:px-6"
          >
            <Plus className="mr-2 h-4 w-4" />
            Ajouter un élève
          </Button>
        }
      />

      <div className="rounded-2xl border border-blue-100/90 bg-gradient-to-br from-blue-50/90 via-white to-sky-50/70 px-4 py-4 sm:px-5 sm:py-5">
        <p className="text-sm leading-relaxed text-slate-600">
          Gérez les inscriptions au service, suivez les paiements mensuels et consultez la situation
          de chaque élève pour le mois sélectionné.
        </p>
      </div>

      {message && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden />
          <p className="leading-relaxed">{message}</p>
        </div>
      )}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden />
          <p className="leading-relaxed">{error}</p>
        </div>
      )}

      {/* Synthèse du mois */}
      <section aria-labelledby="garde-dejeuner-summary">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="garde-dejeuner-summary" className="text-base font-semibold text-slate-900 sm:text-lg">
              Synthèse — {formatYearMonthLabel(yearMonth)}
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              {summary.activeCount} élève(s) actif(s) sur {summary.enrolledCount} inscrit(s)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="garde-dejeuner-month" className="shrink-0 text-sm text-slate-600">
              Mois
            </Label>
            <Input
              id="garde-dejeuner-month"
              type="month"
              className="admin-filter-input w-full max-w-[200px]"
              value={yearMonth}
              onChange={(e) => setYearMonth(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Card className="admin-data-card overflow-hidden border-emerald-100">
            <CardContent className="flex items-start gap-3 p-4 sm:p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <Wallet className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Payé</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-900 sm:text-[1.65rem]">{paidTotal}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="admin-data-card overflow-hidden border-amber-100">
            <CardContent className="flex items-start gap-3 p-4 sm:p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <AlertCircle className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">Non payé</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-amber-900 sm:text-[1.65rem]">{unpaidTotal}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="admin-data-card overflow-hidden">
            <CardContent className="flex items-start gap-3 p-4 sm:p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                <Users className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Inscrits</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900 sm:text-[1.65rem]">
                  {summary.enrolledCount}
                </p>
              </div>
            </CardContent>
          </Card>
          <Card className="admin-data-card overflow-hidden">
            <CardContent className="flex items-start gap-3 p-4 sm:p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
                <CheckCircle2 className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Actifs</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900 sm:text-[1.65rem]">
                  {summary.activeCount}
                </p>
                <p className="mt-1 text-xs text-slate-500">Tarif par défaut : {defaultFee} DH / mois</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Recherche + filtres */}
      <AdminFilterPanel onReset={resetFilters}>
        <AdminSearchInput
          value={search}
          onChange={setSearch}
          placeholder="Rechercher par nom, prénom ou email…"
        />
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setStatusFilter(f.value)}
              className={`min-h-[44px] rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                statusFilter === f.value
                  ? "bg-blue-600 text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <AdminFilterField label="Classe">
          <select
            className="admin-filter-input w-full min-h-[44px]"
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
          >
            <option value="">Toutes les classes</option>
            {classes.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </select>
        </AdminFilterField>
      </AdminFilterPanel>

      {/* Liste élèves */}
      <section aria-labelledby="garde-dejeuner-list">
        <h2 id="garde-dejeuner-list" className="mb-3 text-base font-semibold text-slate-900 sm:text-lg">
          Élèves inscrits
          {!loading && items.length > 0 ? (
            <span className="ml-2 text-sm font-normal text-slate-500">({items.length})</span>
          ) : null}
        </h2>

        {loading ? (
          <div className="flex flex-col items-center justify-center gap-2 py-16 text-slate-500">
            <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
            <p className="text-sm">Chargement des inscriptions…</p>
          </div>
        ) : items.length === 0 ? (
          <Card className="admin-data-card">
            <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                <Sandwich className="h-7 w-7" aria-hidden />
              </span>
              <div>
                <p className="font-semibold text-slate-900">Aucun élève inscrit</p>
                <p className="mt-1 max-w-sm text-sm text-slate-500">
                  Ajoutez un élève pour commencer le suivi des paiements Garde Déjeuner.
                </p>
              </div>
              <Button type="button" onClick={openAdd} className="admin-btn-primary mt-1 h-11">
                <Plus className="mr-2 h-4 w-4" />
                Ajouter un élève
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3 sm:gap-4">
            {items.map((row) => {
              const className = row.student.classe?.name ?? row.student.annee
              const paid = parseFloat(row.payment.paid.replace(",", "."))
              const unpaid = parseFloat(row.payment.unpaid.replace(",", "."))
              const monthly = parseFloat(row.monthlyFee.replace(",", "."))
              return (
                <Card key={row.id} className="admin-data-card w-full overflow-hidden">
                  <CardContent className="p-4 sm:p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="flex min-w-0 flex-1 gap-3 sm:gap-4">
                        <div
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 text-sm font-bold text-white shadow-sm"
                          aria-hidden
                        >
                          {studentInitials(row.student.firstName, row.student.lastName)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-semibold text-slate-900 sm:text-lg">
                              {row.student.firstName} {row.student.lastName}
                            </h3>
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                row.active
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {row.active
                                ? GARDE_DEJEUNER_STATUS_LABEL.ACTIVE
                                : GARDE_DEJEUNER_STATUS_LABEL.INACTIVE}
                            </span>
                          </div>
                          <p className="mt-0.5 text-sm text-slate-600">{className}</p>
                          <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                            <CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden />
                            Inscrit le {new Date(row.startDate).toLocaleDateString("fr-FR")}
                          </p>

                          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3 sm:max-w-xl">
                            <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2.5">
                              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                Tarif mensuel
                              </p>
                              <p className="mt-0.5 text-sm font-bold tabular-nums text-slate-900">
                                {monthly.toLocaleString("fr-FR")} DH
                              </p>
                            </div>
                            <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 px-3 py-2.5">
                              <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
                                Payé ({yearMonth})
                              </p>
                              <p className="mt-0.5 text-sm font-bold tabular-nums text-emerald-900">
                                {formatDh(paid)}
                              </p>
                            </div>
                            <div className="rounded-xl border border-amber-100 bg-amber-50/70 px-3 py-2.5">
                              <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">
                                Reste dû
                              </p>
                              <p className="mt-0.5 text-sm font-bold tabular-nums text-amber-900">
                                {formatDh(unpaid)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap lg:max-w-[280px] lg:flex-col">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="min-h-[44px] justify-center"
                          onClick={() => openEdit(row)}
                          disabled={saving}
                        >
                          <Pencil className="mr-1.5 h-4 w-4 shrink-0" />
                          Modifier
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="min-h-[44px] justify-center border-emerald-200 text-emerald-800 hover:bg-emerald-50"
                          onClick={() => openPay(row)}
                          disabled={saving || !row.active}
                        >
                          <Wallet className="mr-1.5 h-4 w-4 shrink-0" />
                          Payer
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="min-h-[44px] justify-center"
                          onClick={() => toggleActive(row)}
                          disabled={saving}
                        >
                          <UserX className="mr-1.5 h-4 w-4 shrink-0" />
                          {row.active ? "Désactiver" : "Activer"}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="min-h-[44px] justify-center text-red-600 hover:bg-red-50"
                          onClick={() => deleteEnrollment(row)}
                          disabled={saving}
                        >
                          <Trash2 className="mr-1.5 h-4 w-4 shrink-0" />
                          Supprimer
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </section>

      {/* FAB mobile */}
      <button
        type="button"
        onClick={openAdd}
        className="fixed bottom-6 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg transition-transform hover:scale-105 active:scale-95 sm:hidden"
        aria-label="Ajouter un élève"
      >
        <Plus className="h-6 w-6" />
      </button>

      {/* Dialog ajout — modal natif centré (évite l'affichage en bas de page) */}
      <dialog
        ref={addDialogRef}
        onCancel={() => setAddOpen(false)}
        className="garde-dejeuner-add-dialog w-[min(28rem,calc(100vw-2rem))] max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Ajouter un élève</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-500">
              Recherchez l&apos;élève, indiquez la date de début et le tarif mensuel du Garde Déjeuner.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAddOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Fermer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label className="text-sm font-medium text-slate-700">Rechercher un élève</Label>
            <Input
              placeholder="Prénom, nom ou email…"
              className="admin-filter-input"
              value={studentSearch}
              onChange={(e) => {
                setStudentSearch(e.target.value)
                setPickStudentId(null)
              }}
            />
            {studentHits.length > 0 && (
              <ul className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 text-sm shadow-sm">
                {studentHits.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      className={`flex w-full min-h-[48px] flex-col items-start px-3 py-2.5 text-left transition-colors hover:bg-blue-50 ${
                        pickStudentId === s.id ? "bg-blue-50 ring-1 ring-inset ring-blue-200" : ""
                      }`}
                      onClick={() => setPickStudentId(s.id)}
                    >
                      <span className="font-medium text-slate-900">
                        {s.firstName} {s.lastName}
                      </span>
                      <span className="text-xs text-slate-500">
                        {s.classe?.name ?? "—"} · {s.email}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label className="text-sm font-medium text-slate-700">Date de début</Label>
              <Input
                type="date"
                className="admin-filter-input"
                value={formStartDate}
                onChange={(e) => setFormStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium text-slate-700">Tarif mensuel (DH)</Label>
              <Input
                type="number"
                min={0}
                step="0.01"
                className="admin-filter-input"
                value={formFee}
                onChange={(e) => setFormFee(e.target.value)}
              />
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-3">
            <Label htmlFor="add-active" className="text-sm font-medium text-slate-700">
              Service actif
            </Label>
            <Switch id="add-active" checked={formActive} onCheckedChange={setFormActive} />
          </div>
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={() => setAddOpen(false)} className="w-full sm:w-auto">
            Annuler
          </Button>
          <Button
            type="button"
            onClick={createEnrollment}
            disabled={saving || !pickStudentId}
            className="admin-btn-primary w-full sm:w-auto"
          >
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
            Inscrire
          </Button>
        </div>
      </dialog>

      {/* Dialog modification */}
      <Dialog open={!!editRow} onOpenChange={(o) => !o && setEditRow(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg text-slate-900">Modifier l&apos;inscription</DialogTitle>
            {editRow && (
              <DialogDescription className="text-sm text-slate-500">
                {editRow.student.firstName} {editRow.student.lastName}
                {editRow.student.classe?.name ? ` · ${editRow.student.classe.name}` : ""}
              </DialogDescription>
            )}
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label className="text-sm font-medium text-slate-700">Date de début</Label>
                <Input
                  type="date"
                  className="admin-filter-input"
                  value={formStartDate}
                  onChange={(e) => setFormStartDate(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium text-slate-700">Tarif mensuel (DH)</Label>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  className="admin-filter-input"
                  value={formFee}
                  onChange={(e) => setFormFee(e.target.value)}
                />
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-3">
              <Label htmlFor="edit-active" className="text-sm font-medium text-slate-700">
                Service actif
              </Label>
              <Switch id="edit-active" checked={formActive} onCheckedChange={setFormActive} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setEditRow(null)}>
              Annuler
            </Button>
            <Button type="button" onClick={saveEdit} disabled={saving} className="admin-btn-primary">
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Enregistrer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog paiement */}
      <Dialog open={!!payRow} onOpenChange={(o) => !o && setPayRow(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-lg text-slate-900">Enregistrer un paiement</DialogTitle>
            {payRow && (
              <DialogDescription className="text-sm leading-relaxed text-slate-500">
                {payRow.student.firstName} {payRow.student.lastName}
                <br />
                Période : {formatYearMonthLabel(yearMonth)}
              </DialogDescription>
            )}
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label className="text-sm font-medium text-slate-700">Montant (DH)</Label>
            <Input
              type="number"
              min={0.01}
              step="0.01"
              className="admin-filter-input"
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPayRow(null)}>
              <X className="mr-1 h-4 w-4" />
              Annuler
            </Button>
            <Button type="button" onClick={recordPayment} disabled={saving} className="admin-btn-primary">
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Valider
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
