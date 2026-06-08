/**
 * Admin — Garde Déjeuner (inscriptions + paiements, web & mobile)
 */

"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import {
  Loader2,
  Plus,
  Pencil,
  Trash2,
  UserX,
  Utensils,
  Wallet,
  X,
} from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/frontend/components/ui/card"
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
    <div className="relative space-y-5 pb-24 sm:space-y-6 sm:pb-8">
      <PageHeader
        title={
          <span className="inline-flex items-center gap-2">
            <Utensils className="h-7 w-7 text-blue-600" aria-hidden />
            Garde Déjeuner
          </span>
        }
        subtitle="Surveillance et encadrement pendant la pause de midi (repas apporté de la maison)."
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

      {message && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>
      )}

      {/* Carte synthèse paiements */}
      <Card className="admin-data-card w-full overflow-hidden">
        <CardHeader className="border-b border-slate-100 pb-3">
          <CardTitle className="flex items-center gap-2 text-lg text-slate-900">
            <Wallet className="h-5 w-5 text-blue-600" />
            Suivi des paiements — {yearMonth}
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
            <Label className="text-sm text-slate-600 shrink-0">Mois</Label>
            <Input
              type="month"
              className="admin-filter-input max-w-[200px]"
              value={yearMonth}
              onChange={(e) => setYearMonth(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4">
              <p className="text-sm font-medium text-emerald-800">Payé</p>
              <p className="mt-1 text-2xl font-bold text-emerald-900 sm:text-3xl">
                <span className="inline-block rounded-lg bg-emerald-600 px-3 py-1 text-white">{paidTotal}</span>
              </p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4">
              <p className="text-sm font-medium text-amber-800">Non payé</p>
              <p className="mt-1 text-2xl font-bold text-amber-900 sm:text-3xl">
                <span className="inline-block rounded-lg bg-amber-500 px-3 py-1 text-white">{unpaidTotal}</span>
              </p>
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            {summary.activeCount} élève(s) actif(s) sur {summary.enrolledCount} inscrit(s)
          </p>
        </CardContent>
      </Card>

      {/* Recherche + filtres */}
      <AdminFilterPanel onReset={resetFilters}>
        <AdminSearchInput
          value={search}
          onChange={setSearch}
          placeholder="Rechercher un élève..."
        />
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setStatusFilter(f.value)}
              className={`rounded-full px-4 py-2 text-sm font-medium transition-colors min-h-[44px] ${
                statusFilter === f.value
                  ? "bg-blue-600 text-white"
                  : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <AdminFilterField label="Par classe">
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
      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-500">
          <Loader2 className="mr-2 h-6 w-6 animate-spin" />
          Chargement…
        </div>
      ) : items.length === 0 ? (
        <Card className="admin-data-card">
          <CardContent className="py-12 text-center text-slate-500">
            Aucun élève inscrit. Utilisez le bouton Ajouter pour commencer.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:gap-4">
          {items.map((row) => {
            const className = row.student.classe?.name ?? row.student.annee
            const paid = parseFloat(row.payment.paid.replace(",", "."))
            const unpaid = parseFloat(row.payment.unpaid.replace(",", "."))
            return (
              <Card key={row.id} className="admin-data-card w-full overflow-hidden">
                <CardContent className="p-4 sm:p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-semibold text-slate-900 sm:text-lg">
                        {row.student.firstName} {row.student.lastName}
                      </h3>
                      <p className="text-sm text-slate-600">{className}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            row.active
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {row.active ? GARDE_DEJEUNER_STATUS_LABEL.ACTIVE : GARDE_DEJEUNER_STATUS_LABEL.INACTIVE}
                        </span>
                        <span className="text-sm font-medium text-slate-700">
                          {parseFloat(row.monthlyFee).toLocaleString("fr-FR")} DH / mois
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        Inscrit le {new Date(row.startDate).toLocaleDateString("fr-FR")}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2 text-xs">
                        <span className="rounded-md bg-emerald-100 px-2 py-1 text-emerald-800">
                          Payé : {formatDh(paid)}
                        </span>
                        <span className="rounded-md bg-amber-100 px-2 py-1 text-amber-800">
                          Dû : {formatDh(unpaid)}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 sm:flex-col sm:items-stretch lg:flex-row">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="min-h-[44px] flex-1 sm:flex-none"
                        onClick={() => openEdit(row)}
                        disabled={saving}
                      >
                        <Pencil className="mr-1.5 h-4 w-4" />
                        Modifier
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="min-h-[44px] flex-1 sm:flex-none"
                        onClick={() => openPay(row)}
                        disabled={saving || !row.active}
                      >
                        <Wallet className="mr-1.5 h-4 w-4" />
                        Payer
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="min-h-[44px] flex-1 sm:flex-none"
                        onClick={() => toggleActive(row)}
                        disabled={saving}
                      >
                        <UserX className="mr-1.5 h-4 w-4" />
                        {row.active ? "Désactiver" : "Activer"}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="min-h-[44px] flex-1 text-red-600 hover:bg-red-50 sm:flex-none"
                        onClick={() => deleteEnrollment(row)}
                        disabled={saving}
                      >
                        <Trash2 className="mr-1.5 h-4 w-4" />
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

      {/* FAB mobile */}
      <button
        type="button"
        onClick={openAdd}
        className="fixed bottom-6 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg transition-transform hover:scale-105 active:scale-95 sm:hidden"
        aria-label="Ajouter un élève"
      >
        <Plus className="h-6 w-6" />
      </button>

      {/* Dialog ajout */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ajouter un élève</DialogTitle>
            <DialogDescription>
              Sélectionnez un élève, la date de début et le tarif mensuel du Garde Déjeuner.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Rechercher un élève</Label>
              <Input
                placeholder="Prénom, nom ou email…"
                value={studentSearch}
                onChange={(e) => {
                  setStudentSearch(e.target.value)
                  setPickStudentId(null)
                }}
              />
              {studentHits.length > 0 && (
                <ul className="max-h-36 overflow-y-auto rounded-md border border-slate-200 text-sm">
                  {studentHits.map((s) => (
                    <li key={s.id}>
                      <button
                        type="button"
                        className={`flex w-full flex-col items-start px-3 py-2.5 text-left hover:bg-blue-50 min-h-[44px] ${
                          pickStudentId === s.id ? "bg-blue-100" : ""
                        }`}
                        onClick={() => setPickStudentId(s.id)}
                      >
                        <span className="font-medium">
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
            <div className="space-y-2">
              <Label>Date de début</Label>
              <Input type="date" value={formStartDate} onChange={(e) => setFormStartDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Tarif mensuel (DH)</Label>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={formFee}
                onChange={(e) => setFormFee(e.target.value)}
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="add-active">Service actif</Label>
              <Switch id="add-active" checked={formActive} onCheckedChange={setFormActive} />
            </div>
          </div>
          <DialogFooter className="flex-col gap-2 sm:flex-row">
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
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog modification */}
      <Dialog open={!!editRow} onOpenChange={(o) => !o && setEditRow(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Modifier l&apos;inscription</DialogTitle>
            {editRow && (
              <DialogDescription>
                {editRow.student.firstName} {editRow.student.lastName}
              </DialogDescription>
            )}
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Date de début</Label>
              <Input type="date" value={formStartDate} onChange={(e) => setFormStartDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Tarif mensuel (DH)</Label>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={formFee}
                onChange={(e) => setFormFee(e.target.value)}
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="edit-active">Service actif</Label>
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
            <DialogTitle>Enregistrer un paiement</DialogTitle>
            {payRow && (
              <DialogDescription>
                {payRow.student.firstName} {payRow.student.lastName} — {yearMonth}
              </DialogDescription>
            )}
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label>Montant (DH)</Label>
            <Input
              type="number"
              min={0.01}
              step="0.01"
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
