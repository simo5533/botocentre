/**
 * Admin — Trésorerie : montants mensuels par élève (historique conservé)
 */

"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { Calendar, ChevronDown, ChevronRight, FileDown, History, Loader2, RefreshCw, Save, Search, UserCircle2, Users, Wallet } from "lucide-react"
import "@/frontend/styles/admin-treasury.css"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"
import {
  type PaymentMethodCode,
  paymentMethodLabel,
  paymentMethodSelectOptions,
} from "@/lib/payment-methods"
import { PAYMENT_MOTIF_SUGGESTIONS } from "@/lib/payment-motifs"
import { PageHeader } from "@/frontend/components/admin-ui"
import { CentreFinancePanel } from "@/frontend/components/admin/CentreFinancePanel"
import { TreasuryAnalyticsBot } from "@/frontend/components/admin/TreasuryAnalyticsBot"

type MonthRow = {
  id: number
  firstName: string
  lastName: string
  email: string
  filiere: string
  annee: string
  inscriptionFee: string | null
  inscriptionFeePaid: boolean
  transportFee: string | null
  transportFeePaid: boolean
  classe: { id: number; name: string; referenceMonthlyFee: string | null } | null
  subjectMonthlyTotal?: string | null
  subjectEnrollments?: { subjectName: string; feeAmount: string }[]
  latestPayment: {
    amount: string
    createdAt: string | null
    note: string | null
    remise: string | null
    motif: string | null
    description: string | null
    paymentMethod: string | null
    entryCount: number
  }
}

type RecapStudentRow = {
  id: number
  firstName: string
  lastName: string
  email: string
  filiere: string
  annee: string
  financialStatus: string
  classe: { name: string; referenceMonthlyFee: string | null } | null
  inscriptionFee: string | null
  inscriptionFeePaid: boolean
  transportFee: string | null
  transportFeePaid: boolean
  monthPayment: {
    amount: string
    remise: string | null
    paymentMethod: string | null
    entryCount: number
    latestAt: string | null
  } | null
  lifetime: {
    totalAmount: string
    totalRemise: string
    entryCount: number
    monthsCount: number
  }
}

type RecapSummary = {
  studentCount: number
  paidThisMonthCount: number
  monthTotalAmount: number
  monthTotalRemise: number
  lifetimeTotalAmount: number
  lifetimeTotalRemise: number
  inscriptionPaidCount: number
  transportPaidCount: number
  inscriptionFeesTotal: number
  transportFeesTotal: number
}

type HistoryRow = {
  id: number
  studentId: number
  yearMonth: string
  amount: string
  paymentMethod: string | null
  note: string | null
  remise: string | null
  motif: string | null
  description: string | null
  createdAt: string
  student: { id: number; firstName: string; lastName: string; email: string }
  recordedBy: { id: number; email: string; name: string } | null
}

function defaultYearMonth(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
}

function formatDh(n: string): string {
  const x = parseFloat(n)
  if (Number.isNaN(x)) return "—"
  return `${x.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DH`
}

function formatDhNum(n: number): string {
  return `${n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DH`
}

export default function AdminPaymentsPage() {
  const [yearMonth, setYearMonth] = useState(defaultYearMonth)
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [rows, setRows] = useState<MonthRow[]>([])
  const [amountDraft, setAmountDraft] = useState<Record<number, string>>({})
  const [methodDraft, setMethodDraft] = useState<Record<number, PaymentMethodCode>>({})
  const [remiseDraft, setRemiseDraft] = useState<Record<number, string>>({})
  const [motifDraft, setMotifDraft] = useState<Record<number, string>>({})
  const [descriptionDraft, setDescriptionDraft] = useState<Record<number, string>>({})
  const [inscriptionFeeDraft, setInscriptionFeeDraft] = useState<Record<number, string>>({})
  const [inscriptionPaidDraft, setInscriptionPaidDraft] = useState<Record<number, boolean>>({})
  const [transportFeeDraft, setTransportFeeDraft] = useState<Record<number, string>>({})
  const [transportPaidDraft, setTransportPaidDraft] = useState<Record<number, boolean>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saveMessage, setSaveMessage] = useState<string | null>(null)
  const [history, setHistory] = useState<HistoryRow[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [expandedStudentId, setExpandedStudentId] = useState<number | null>(null)
  const [pdfDownloadingId, setPdfDownloadingId] = useState<number | null>(null)
  const [recapStudents, setRecapStudents] = useState<RecapStudentRow[]>([])
  const [recapSummary, setRecapSummary] = useState<RecapSummary | null>(null)
  const [recapLoading, setRecapLoading] = useState(true)
  const [recapPdfLoading, setRecapPdfLoading] = useState(false)

  const loadRecap = useCallback(async () => {
    setRecapLoading(true)
    try {
      const params = new URLSearchParams({
        yearMonth,
        ...(search.trim() ? { q: search.trim() } : {}),
      })
      const res = await fetch(`/api/admin/payments/recap?${params}`, { credentials: "include" })
      const data = await res.json()
      if (res.ok && data.success && data.data) {
        setRecapStudents(data.data.students ?? [])
        setRecapSummary(data.data.summary ?? null)
      } else {
        setRecapStudents([])
        setRecapSummary(null)
      }
    } catch {
      setRecapStudents([])
      setRecapSummary(null)
    } finally {
      setRecapLoading(false)
    }
  }, [yearMonth, search])

  useEffect(() => {
    loadRecap()
  }, [loadRecap])

  const loadMonth = useCallback(async () => {
    setLoading(true)
    setError(null)
    setSaveMessage(null)
    try {
      const params = new URLSearchParams({
        yearMonth,
        page: String(page),
        pageSize: "25",
        ...(search.trim() ? { q: search.trim() } : {}),
      })
      const res = await fetch(`/api/admin/payments/month?${params}`, { credentials: "include" })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || "Chargement impossible")
        setRows([])
        return
      }
      if (data.success && data.data) {
        const items: MonthRow[] = data.data.items ?? []
        setRows(items)
        setTotalPages(data.data.pagination?.totalPages ?? 1)
        const draft: Record<number, string> = {}
        const mDraft: Record<number, PaymentMethodCode> = {}
        const rDraft: Record<number, string> = {}
        const motifD: Record<number, string> = {}
        const descD: Record<number, string> = {}
        const inscFee: Record<number, string> = {}
        const inscPaid: Record<number, boolean> = {}
        const transpFee: Record<number, string> = {}
        const transpPaid: Record<number, boolean> = {}
        const methodOptions = paymentMethodSelectOptions()
        const defaultMethod = methodOptions[0]?.value ?? "CASH"
        for (const r of items) {
          const ref = r.subjectMonthlyTotal || r.classe?.referenceMonthlyFee
          const hasLatest = Boolean(r.latestPayment.amount)
          if (hasLatest) {
            draft[r.id] = String(r.latestPayment.amount).replace(",", ".")
          } else if (ref) {
            draft[r.id] = String(ref).replace(",", ".")
          } else {
            draft[r.id] = ""
          }
          const lastM = r.latestPayment.paymentMethod
          mDraft[r.id] =
            lastM === "CHEQUE" || lastM === "TRANSFER" || lastM === "OTHER" || lastM === "CASH"
              ? lastM
              : defaultMethod
          rDraft[r.id] = r.latestPayment.remise ? String(r.latestPayment.remise).replace(",", ".") : ""
          motifD[r.id] = r.latestPayment.motif ?? ""
          descD[r.id] = r.latestPayment.description ?? r.latestPayment.note ?? ""
          inscFee[r.id] = r.inscriptionFee ? String(r.inscriptionFee).replace(",", ".") : ""
          inscPaid[r.id] = Boolean(r.inscriptionFeePaid)
          transpFee[r.id] = r.transportFee ? String(r.transportFee).replace(",", ".") : ""
          transpPaid[r.id] = Boolean(r.transportFeePaid)
        }
        setAmountDraft(draft)
        setMethodDraft(mDraft)
        setRemiseDraft(rDraft)
        setMotifDraft(motifD)
        setDescriptionDraft(descD)
        setInscriptionFeeDraft(inscFee)
        setInscriptionPaidDraft(inscPaid)
        setTransportFeeDraft(transpFee)
        setTransportPaidDraft(transpPaid)
      }
    } catch {
      setError("Erreur réseau")
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [yearMonth, page, search])

  useEffect(() => {
    loadMonth()
  }, [loadMonth])

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true)
    try {
      const params = new URLSearchParams({ limit: "40", yearMonth })
      const res = await fetch(`/api/admin/payments/history?${params}`, { credentials: "include" })
      const data = await res.json()
      if (res.ok && data.success) {
        setHistory(data.data?.items ?? [])
      }
    } catch {
      // ignore
    } finally {
      setHistoryLoading(false)
    }
  }, [yearMonth])

  useEffect(() => {
    loadHistory()
  }, [loadHistory])

  const pendingEntries = useMemo(() => {
    const out: {
      studentId: number
      amount: number
      remise: number | null
      motif: string | null
      description: string | null
      paymentMethod: PaymentMethodCode
    }[] = []
    for (const r of rows) {
      const raw = (amountDraft[r.id] ?? "").trim().replace(",", ".")
      if (raw === "") continue
      const amount = Number(raw)
      if (!Number.isFinite(amount) || amount < 0) continue
      const remiseRaw = (remiseDraft[r.id] ?? "").trim().replace(",", ".")
      let remise: number | null = null
      if (remiseRaw !== "") {
        const rv = Number(remiseRaw)
        if (Number.isFinite(rv) && rv >= 0) remise = rv
      }
      const motif = (motifDraft[r.id] ?? "").trim() || null
      const description = (descriptionDraft[r.id] ?? "").trim() || null
      out.push({
        studentId: r.id,
        amount,
        remise,
        motif,
        description,
        paymentMethod: methodDraft[r.id] ?? "CASH",
      })
    }
    return out
  }, [rows, amountDraft, methodDraft, remiseDraft, motifDraft, descriptionDraft])

  const pendingFeeEntries = useMemo(() => {
    const parseFee = (raw: string): number | null => {
      const t = raw.trim().replace(",", ".")
      if (t === "") return null
      const n = Number(t)
      return Number.isFinite(n) && n >= 0 ? n : null
    }
    return rows.map((r) => ({
      studentId: r.id,
      inscriptionFee: parseFee(inscriptionFeeDraft[r.id] ?? ""),
      inscriptionFeePaid: Boolean(inscriptionPaidDraft[r.id]),
      transportFee: parseFee(transportFeeDraft[r.id] ?? ""),
      transportFeePaid: Boolean(transportPaidDraft[r.id]),
    }))
  }, [rows, inscriptionFeeDraft, inscriptionPaidDraft, transportFeeDraft, transportPaidDraft])

  const downloadRecapPdf = async () => {
    setRecapPdfLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({
        yearMonth,
        ...(search.trim() ? { q: search.trim() } : {}),
      })
      const res = await fetch(`/api/admin/payments/export-pdf?${params}`, { credentials: "include" })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data?.error ?? "Export PDF récap impossible")
        return
      }
      const blob = await res.blob()
      const disposition = res.headers.get("Content-Disposition") ?? ""
      const match = disposition.match(/filename\*=UTF-8''([^;]+)|filename="([^"]+)"/i)
      const filename = match
        ? decodeURIComponent(match[1] ?? match[2] ?? `recap-paiements-${yearMonth}.pdf`)
        : `recap-paiements-${yearMonth}.pdf`
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch {
      setError("Erreur réseau lors de l'export PDF récap")
    } finally {
      setRecapPdfLoading(false)
    }
  }

  const downloadPaymentPdf = async (studentId: number, firstName: string, lastName: string) => {
    setPdfDownloadingId(studentId)
    setError(null)
    try {
      const res = await fetch(`/api/admin/students/${studentId}/export-payment-pdf`, {
        credentials: "include",
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data?.error ?? "Export PDF impossible")
        return
      }
      const blob = await res.blob()
      const disposition = res.headers.get("Content-Disposition") ?? ""
      const match = disposition.match(/filename\*=UTF-8''([^;]+)|filename="([^"]+)"/i)
      const filename = match
        ? decodeURIComponent(match[1] ?? match[2] ?? `paiements-${firstName}-${lastName}.pdf`)
        : `paiements-${firstName}-${lastName}.pdf`
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch {
      setError("Erreur réseau lors de l'export PDF")
    } finally {
      setPdfDownloadingId(null)
    }
  }

  const handleSave = async () => {
    if (pendingEntries.length === 0 && pendingFeeEntries.length === 0) {
      setSaveMessage("Saisissez au moins un montant ou des frais pour un élève.")
      return
    }
    setSaving(true)
    setSaveMessage(null)
    setError(null)
    try {
      const messages: string[] = []

      if (pendingFeeEntries.length > 0) {
        const feesRes = await fetch("/api/admin/payments/student-fees", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ entries: pendingFeeEntries }),
        })
        const feesData = await feesRes.json()
        if (!feesRes.ok) {
          setError(feesData.error || "Enregistrement des frais impossible")
          return
        }
        messages.push(
          `Frais inscription / transport : ${feesData.data?.updated?.length ?? pendingFeeEntries.length} élève(s).`,
        )
      }

      if (pendingEntries.length > 0) {
        const res = await fetch("/api/admin/payments/month", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ yearMonth, entries: pendingEntries }),
        })
        const data = await res.json()
        if (!res.ok) {
          setError(data.error || "Enregistrement mensuel impossible")
          return
        }
        messages.push(
          `${data.data?.created?.length ?? pendingEntries.length} ligne(s) mensuelle(s) pour ${yearMonth}.`,
        )
      }

      setSaveMessage(messages.join(" "))
      await loadMonth()
      await loadHistory()
      await loadRecap()
    } catch {
      setError("Erreur réseau")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="admin-treasury-page space-y-5 sm:space-y-6">
      <CentreFinancePanel />
      <PageHeader
        className="admin-treasury-page__header"
        title="Trésorerie"
        subtitle="Saisissez les montants mensuels (MAD) par élève, une remise ou un motif si besoin. Les montants vides sont préremplis avec le tarif des matières, ou le tarif de référence du groupe."
      />

      <section aria-label="Filtres trésorerie" className="admin-treasury-toolbar">
        <div className="admin-treasury-toolbar__inner">
          <div className="admin-treasury-toolbar__row">
            <div className="min-w-0 flex-1 space-y-1.5">
              <Label htmlFor="yearMonth" className="admin-treasury-toolbar__label">
                Mois à traiter
              </Label>
              <div className="admin-treasury-toolbar__month-wrap">
                <Calendar className="admin-treasury-toolbar__month-icon h-4 w-4" aria-hidden="true" />
                <Input
                  id="yearMonth"
                  type="month"
                  value={yearMonth}
                  onChange={(e) => {
                    setYearMonth(e.target.value)
                    setPage(1)
                  }}
                  className="admin-treasury-toolbar__month-input shadow-none focus-visible:ring-0"
                />
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              className="admin-treasury-toolbar__refresh shadow-none"
              onClick={() => {
                loadMonth()
                loadRecap()
              }}
              disabled={loading || recapLoading}
            >
              {loading || recapLoading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
              )}
              Rafraîchir
            </Button>
          </div>

          <div className="admin-treasury-toolbar__search-wrap">
            <Search className="admin-treasury-toolbar__search-icon h-4 w-4" aria-hidden="true" />
            <Input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Nom, prénom ou email…"
              aria-label="Rechercher un élève"
              className="admin-treasury-toolbar__search-input shadow-none focus-visible:ring-0"
            />
          </div>
        </div>
      </section>

      <TreasuryAnalyticsBot yearMonth={yearMonth} search={search} />

      {error && (
        <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-red-800 text-sm">{error}</div>
      )}
      {saveMessage && (
        <div className="p-3 rounded-lg border border-blue-200 bg-blue-50 text-blue-900 text-sm">{saveMessage}</div>
      )}

      <Card className="admin-data-card overflow-hidden">
        <CardHeader className="space-y-3 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex flex-wrap items-center gap-2 text-base font-bold leading-snug sm:text-lg">
              <Wallet className="h-5 w-5 shrink-0 text-blue-600" />
              <span>Récapitulatif — tous les élèves ({yearMonth})</span>
            </CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={recapPdfLoading || recapLoading}
              onClick={downloadRecapPdf}
            >
              {recapPdfLoading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <FileDown className="mr-2 h-4 w-4" />
              )}
              PDF récap (tous les élèves)
            </Button>
          </div>
          {recapSummary && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-8">
              <div className="admin-treasury-kpi border-slate-200 bg-slate-50">
                <div className="admin-treasury-kpi__label text-slate-500">Élèves</div>
                <div className="admin-treasury-kpi__value">{recapSummary.studentCount}</div>
              </div>
              <div className="admin-treasury-kpi border-emerald-200 bg-emerald-50">
                <div className="admin-treasury-kpi__label text-emerald-700">Payés ce mois</div>
                <div className="admin-treasury-kpi__value text-emerald-900">{recapSummary.paidThisMonthCount}</div>
              </div>
              <div className="admin-treasury-kpi border-blue-200 bg-blue-50">
                <div className="admin-treasury-kpi__label text-blue-700">Total mois</div>
                <div className="admin-treasury-kpi__value text-blue-900">{formatDhNum(recapSummary.monthTotalAmount)}</div>
              </div>
              <div className="admin-treasury-kpi border-amber-200 bg-amber-50">
                <div className="admin-treasury-kpi__label text-amber-700">Remises mois</div>
                <div className="admin-treasury-kpi__value text-amber-900">{formatDhNum(recapSummary.monthTotalRemise)}</div>
              </div>
              <div className="admin-treasury-kpi border-indigo-200 bg-indigo-50">
                <div className="admin-treasury-kpi__label text-indigo-700">Total cumulé</div>
                <div className="admin-treasury-kpi__value text-indigo-900">{formatDhNum(recapSummary.lifetimeTotalAmount)}</div>
              </div>
              <div className="admin-treasury-kpi border-violet-200 bg-violet-50">
                <div className="admin-treasury-kpi__label text-violet-700">Remises cumulées</div>
                <div className="admin-treasury-kpi__value text-violet-900">{formatDhNum(recapSummary.lifetimeTotalRemise)}</div>
              </div>
              <div className="admin-treasury-kpi border-cyan-200 bg-cyan-50">
                <div className="admin-treasury-kpi__label text-cyan-700">Inscription payée</div>
                <div className="admin-treasury-kpi__value text-cyan-900">
                  {recapSummary.inscriptionPaidCount}
                  <span className="ml-1 text-xs font-normal text-cyan-700">
                    / {formatDhNum(recapSummary.inscriptionFeesTotal)}
                  </span>
                </div>
              </div>
              <div className="admin-treasury-kpi border-teal-200 bg-teal-50">
                <div className="admin-treasury-kpi__label text-teal-700">Transport payé</div>
                <div className="admin-treasury-kpi__value text-teal-900">
                  {recapSummary.transportPaidCount}
                  <span className="ml-1 text-xs font-normal text-teal-700">
                    / {formatDhNum(recapSummary.transportFeesTotal)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </CardHeader>
        <CardContent className="p-0 sm:p-0">
          {recapLoading ? (
            <div className="flex items-center justify-center py-10 text-slate-500 gap-2 px-4">
              <Loader2 className="w-5 h-5 animate-spin" />
              Chargement du récapitulatif…
            </div>
          ) : recapStudents.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center px-4">Aucun élève.</p>
          ) : (
            <>
              <div className="admin-treasury-recap-cards">
                {recapStudents.map((st) => {
                  const isPaidThisMonth = Boolean(st.monthPayment?.amount?.trim())
                  return (
                    <article key={st.id} className="admin-treasury-recap-card">
                      <div className="admin-treasury-recap-card__name">
                        {st.firstName} {st.lastName}
                      </div>
                      <div className="admin-treasury-recap-card__email">{st.email}</div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="admin-table-badge admin-table-badge--info">{st.classe?.name ?? "—"}</span>
                        <span
                          className={`admin-table-badge ${
                            isPaidThisMonth ? "admin-table-badge--success" : "admin-table-badge--danger"
                          }`}
                        >
                          {isPaidThisMonth ? "Payé" : "Non payé"}
                        </span>
                      </div>
                      <dl className="admin-treasury-recap-card__grid">
                        <div>
                          <dt className="admin-treasury-recap-card__label">Mois ({yearMonth})</dt>
                          <dd className="admin-treasury-recap-card__value">
                            {st.monthPayment?.amount ? formatDh(st.monthPayment.amount) : "—"}
                          </dd>
                        </div>
                        <div>
                          <dt className="admin-treasury-recap-card__label">Remise</dt>
                          <dd className="admin-treasury-recap-card__value text-emerald-700">
                            {st.monthPayment?.remise ? formatDh(st.monthPayment.remise) : "—"}
                          </dd>
                        </div>
                        <div>
                          <dt className="admin-treasury-recap-card__label">Mode</dt>
                          <dd className="admin-treasury-recap-card__value">
                            {paymentMethodLabel(st.monthPayment?.paymentMethod)}
                          </dd>
                        </div>
                        <div>
                          <dt className="admin-treasury-recap-card__label">Total cumulé</dt>
                          <dd className="admin-treasury-recap-card__value text-indigo-800">
                            {formatDh(st.lifetime.totalAmount)}
                          </dd>
                        </div>
                        <div>
                          <dt className="admin-treasury-recap-card__label">Inscription</dt>
                          <dd className="admin-treasury-recap-card__value">
                            {st.inscriptionFee ? formatDh(st.inscriptionFee) : "—"}
                            <span
                              className={`ml-1 admin-table-badge ${
                                st.inscriptionFeePaid
                                  ? "admin-table-badge--success"
                                  : "admin-table-badge--danger"
                              }`}
                            >
                              {st.inscriptionFeePaid ? "Payé" : "Non"}
                            </span>
                          </dd>
                        </div>
                        <div>
                          <dt className="admin-treasury-recap-card__label">Transport</dt>
                          <dd className="admin-treasury-recap-card__value">
                            {st.transportFee ? formatDh(st.transportFee) : "—"}
                            <span
                              className={`ml-1 admin-table-badge ${
                                st.transportFeePaid
                                  ? "admin-table-badge--success"
                                  : "admin-table-badge--danger"
                              }`}
                            >
                              {st.transportFeePaid ? "Payé" : "Non"}
                            </span>
                          </dd>
                        </div>
                        <div>
                          <dt className="admin-treasury-recap-card__label">Mois payés</dt>
                          <dd className="admin-treasury-recap-card__value">{st.lifetime.monthsCount}</dd>
                        </div>
                      </dl>
                    </article>
                  )
                })}
              </div>
              <div className="admin-table-wrap hidden sm:block">
            <table className="admin-table min-w-[920px]">
              <thead>
                <tr>
                  <th className="admin-table-sticky w-[9.5rem] max-w-[9.5rem]">Élève</th>
                  <th className="min-w-[130px]">Groupe</th>
                  <th className="w-[112px] text-right">Mois ({yearMonth})</th>
                  <th className="w-[80px] text-right">Remise</th>
                  <th className="w-[88px]">Mode</th>
                  <th className="w-[100px] text-right">Inscription</th>
                  <th className="w-[100px] text-right">Transport</th>
                  <th className="min-w-[112px] text-right">Total cumulé</th>
                  <th className="w-[88px] text-center">Mois payés</th>
                  <th className="min-w-[108px] text-center">Statut</th>
                </tr>
              </thead>
              <tbody>
                {recapStudents.map((st) => {
                  const isPaidThisMonth = Boolean(st.monthPayment?.amount?.trim())
                  return (
                    <tr key={st.id}>
                      <td className="admin-table-sticky w-[9.5rem] max-w-[9.5rem]">
                        <div className="portal-table-stack portal-table-stack--start min-w-0">
                          <span className="portal-table-primary truncate w-full">
                            {st.firstName} {st.lastName}
                          </span>
                          <span
                            className="portal-table-secondary truncate w-full"
                            title={st.email || undefined}
                          >
                            {st.email?.trim() ? st.email : "—"}
                          </span>
                        </div>
                      </td>
                      <td className="max-w-[160px]">
                        <span className="line-clamp-2">{st.classe?.name ?? "—"}</span>
                      </td>
                      <td className="portal-amount">
                        {st.monthPayment?.amount ? formatDh(st.monthPayment.amount) : (
                          <span className="portal-empty-dash">—</span>
                        )}
                      </td>
                      <td className="text-right tabular-nums text-emerald-700">
                        {st.monthPayment?.remise ? formatDh(st.monthPayment.remise) : (
                          <span className="portal-empty-dash">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap">
                        {paymentMethodLabel(st.monthPayment?.paymentMethod) || (
                          <span className="portal-empty-dash">—</span>
                        )}
                      </td>
                      <td className="text-right">
                        <div className="portal-table-stack gap-0.5">
                          <span className="tabular-nums leading-none">
                            {st.inscriptionFee ? formatDh(st.inscriptionFee) : (
                              <span className="portal-empty-dash">—</span>
                            )}
                          </span>
                          <span
                            className={`admin-table-badge ${
                              st.inscriptionFeePaid
                                ? "admin-table-badge--success"
                                : "admin-table-badge--danger"
                            }`}
                          >
                            {st.inscriptionFeePaid ? "Oui" : "Non"}
                          </span>
                        </div>
                      </td>
                      <td className="text-right">
                        <div className="portal-table-stack gap-0.5">
                          <span className="tabular-nums leading-none">
                            {st.transportFee ? formatDh(st.transportFee) : (
                              <span className="portal-empty-dash">—</span>
                            )}
                          </span>
                          <span
                            className={`admin-table-badge ${
                              st.transportFeePaid
                                ? "admin-table-badge--success"
                                : "admin-table-badge--danger"
                            }`}
                          >
                            {st.transportFeePaid ? "Oui" : "Non"}
                          </span>
                        </div>
                      </td>
                      <td className="portal-amount">{formatDh(st.lifetime.totalAmount)}</td>
                      <td className="text-center tabular-nums font-semibold text-slate-800">
                        {st.lifetime.monthsCount}
                      </td>
                      <td className="text-center">
                        <span
                          className={`admin-table-badge ${
                            isPaidThisMonth ? "admin-table-badge--success" : "admin-table-badge--danger"
                          }`}
                        >
                          {isPaidThisMonth ? "Payé" : "Non payé"}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card className="admin-data-card overflow-hidden">
        <CardHeader className="space-y-4 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex flex-wrap items-center gap-2 text-base font-bold leading-snug sm:text-lg">
              <Users className="h-5 w-5 shrink-0 text-blue-600" />
              Liste des élèves
            </CardTitle>
            <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800">
              {rows.length} élève{rows.length !== 1 ? "s" : ""}
            </span>
          </div>
          <CardDescription className="text-sm leading-relaxed text-slate-600">
            Mois {yearMonth} — montants mensuels, frais d&apos;inscription et de transport. Modifiez puis
            enregistrez.
          </CardDescription>
          <Button
            type="button"
            className="h-12 w-full rounded-full bg-gradient-to-r from-blue-600 to-blue-500 text-base font-semibold text-white shadow-[0_8px_26px_rgba(37,99,235,0.35)] hover:from-blue-700 hover:to-blue-600"
            onClick={handleSave}
            disabled={saving || loading || (pendingEntries.length === 0 && pendingFeeEntries.length === 0)}
          >
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Enregistrer (mensuel + frais)
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12 text-slate-500 gap-2">
              <Loader2 className="w-5 h-5 animate-spin" />
              Chargement…
            </div>
          ) : rows.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">Aucun élève pour cette recherche.</p>
          ) : (
            <>
              <div className="space-y-3">
                <div className="hidden grid-cols-12 gap-2 px-2 text-xs font-medium uppercase tracking-wide text-slate-500 sm:grid">
                  <span className="col-span-6">Élève</span>
                  <span className="col-span-3 text-center">Groupe</span>
                  <span className="col-span-2 text-center">Montant</span>
                  <span className="col-span-1" />
                </div>
                {rows.map((r) => (
                  <Card key={r.id} className="overflow-hidden rounded-xl border border-slate-200/90 shadow-sm">
                    <CardContent className="space-y-4 p-4">
                      <button
                        type="button"
                        onClick={() => setExpandedStudentId((prev) => (prev === r.id ? null : r.id))}
                        className="admin-treasury-student-row w-full"
                        aria-expanded={expandedStudentId === r.id}
                      >
                        <div className="admin-treasury-student-row__identity">
                          <UserCircle2 className="h-10 w-10 shrink-0 text-blue-300 sm:h-9 sm:w-9" />
                          <div className="min-w-0">
                            <div className="truncate text-base font-semibold leading-snug text-slate-900 sm:text-sm">
                              {r.firstName} {r.lastName}
                            </div>
                            <div className="truncate text-xs leading-relaxed text-slate-500">{r.email}</div>
                          </div>
                        </div>
                        <div className="admin-treasury-student-row__meta">
                          <span className="inline-flex rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800">
                            {r.classe?.name ?? "—"}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                            <Wallet className="h-3.5 w-3.5 shrink-0" />
                            {(amountDraft[r.id] ?? "").trim() ? `${amountDraft[r.id]} DH` : "À définir"}
                          </span>
                        </div>
                        <div className="admin-treasury-student-row__chevron">
                          {expandedStudentId === r.id ? (
                            <ChevronDown className="h-5 w-5" />
                          ) : (
                            <ChevronRight className="h-5 w-5" />
                          )}
                        </div>
                      </button>

                      {expandedStudentId === r.id && (
                        <>
                          <div className="text-xs text-slate-500">
                            {r.filiere} · {r.annee}
                            {r.subjectMonthlyTotal
                              ? ` · Matières : ${formatDh(r.subjectMonthlyTotal)}${
                                  r.subjectEnrollments?.length
                                    ? ` (${r.subjectEnrollments.map((line) => `${line.subjectName} ${formatDh(line.feeAmount)}`).join(", ")})`
                                    : ""
                                }`
                              : r.classe?.referenceMonthlyFee
                                ? ` · Réf. groupe : ${formatDh(r.classe.referenceMonthlyFee)}`
                                : ""}
                          </div>
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1.5">
                              <Label className="text-xs text-slate-600">Montant (DH)</Label>
                              <Input
                                type="text"
                                inputMode="decimal"
                                placeholder="0"
                                className="h-9"
                                value={amountDraft[r.id] ?? ""}
                                onChange={(e) =>
                                  setAmountDraft((prev) => ({
                                    ...prev,
                                    [r.id]: e.target.value,
                                  }))
                                }
                                aria-label={`Montant pour ${r.firstName} ${r.lastName}`}
                              />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs text-slate-600">Remise (DH)</Label>
                              <Input
                                type="text"
                                inputMode="decimal"
                                placeholder="0"
                                className="h-9"
                                value={remiseDraft[r.id] ?? ""}
                                onChange={(e) =>
                                  setRemiseDraft((prev) => ({ ...prev, [r.id]: e.target.value }))
                                }
                                aria-label={`Remise pour ${r.firstName} ${r.lastName}`}
                              />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs text-slate-600">Motif</Label>
                              <Input
                                type="text"
                                list="payment-motifs"
                                placeholder="ex. Bourse…"
                                className="h-9"
                                value={motifDraft[r.id] ?? ""}
                                onChange={(e) =>
                                  setMotifDraft((prev) => ({ ...prev, [r.id]: e.target.value }))
                                }
                                aria-label={`Motif pour ${r.firstName} ${r.lastName}`}
                              />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs text-slate-600">Règlement</Label>
                              <select
                                className="h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-sm"
                                value={methodDraft[r.id] ?? "CASH"}
                                onChange={(e) =>
                                  setMethodDraft((prev) => ({
                                    ...prev,
                                    [r.id]: e.target.value as PaymentMethodCode,
                                  }))
                                }
                                aria-label={`Mode de règlement pour ${r.firstName} ${r.lastName}`}
                              >
                                {paymentMethodSelectOptions().map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div className="rounded-lg border border-cyan-100 bg-cyan-50/60 p-3 space-y-3">
                            <div className="text-xs font-semibold uppercase tracking-wide text-cyan-800">
                              Frais fixes (hors mensuel)
                            </div>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              <div className="space-y-1.5">
                                <Label className="text-xs text-slate-600">Frais d&apos;inscription (DH)</Label>
                                <Input
                                  type="text"
                                  inputMode="decimal"
                                  placeholder="0"
                                  className="h-9 bg-white"
                                  value={inscriptionFeeDraft[r.id] ?? ""}
                                  onChange={(e) =>
                                    setInscriptionFeeDraft((prev) => ({
                                      ...prev,
                                      [r.id]: e.target.value,
                                    }))
                                  }
                                  aria-label={`Frais d'inscription pour ${r.firstName} ${r.lastName}`}
                                />
                                <label className="flex items-center gap-2 text-xs text-slate-700 pt-1">
                                  <input
                                    type="checkbox"
                                    className="h-4 w-4 rounded border-slate-300"
                                    checked={Boolean(inscriptionPaidDraft[r.id])}
                                    onChange={(e) =>
                                      setInscriptionPaidDraft((prev) => ({
                                        ...prev,
                                        [r.id]: e.target.checked,
                                      }))
                                    }
                                  />
                                  Inscription payée
                                </label>
                              </div>
                              <div className="space-y-1.5">
                                <Label className="text-xs text-slate-600">Frais de transport (DH)</Label>
                                <Input
                                  type="text"
                                  inputMode="decimal"
                                  placeholder="0"
                                  className="h-9 bg-white"
                                  value={transportFeeDraft[r.id] ?? ""}
                                  onChange={(e) =>
                                    setTransportFeeDraft((prev) => ({
                                      ...prev,
                                      [r.id]: e.target.value,
                                    }))
                                  }
                                  aria-label={`Frais de transport pour ${r.firstName} ${r.lastName}`}
                                />
                                <label className="flex items-center gap-2 text-xs text-slate-700 pt-1">
                                  <input
                                    type="checkbox"
                                    className="h-4 w-4 rounded border-slate-300"
                                    checked={Boolean(transportPaidDraft[r.id])}
                                    onChange={(e) =>
                                      setTransportPaidDraft((prev) => ({
                                        ...prev,
                                        [r.id]: e.target.checked,
                                      }))
                                    }
                                  />
                                  Transport payé
                                </label>
                              </div>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <Label className="text-xs text-slate-600">Description</Label>
                            <Input
                              type="text"
                              placeholder="Commentaire…"
                              className="h-9"
                              value={descriptionDraft[r.id] ?? ""}
                              onChange={(e) =>
                                setDescriptionDraft((prev) => ({ ...prev, [r.id]: e.target.value }))
                              }
                              aria-label={`Description pour ${r.firstName} ${r.lastName}`}
                            />
                          </div>

                          {(r.latestPayment.paymentMethod ||
                            r.latestPayment.remise ||
                            r.latestPayment.motif ||
                            r.latestPayment.description ||
                            r.latestPayment.note) && (
                            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                              {r.latestPayment.paymentMethod ? (
                                <div>Mode : {paymentMethodLabel(r.latestPayment.paymentMethod)}</div>
                              ) : null}
                              {r.latestPayment.remise ? (
                                <div className="text-emerald-700">Remise : {formatDh(r.latestPayment.remise)}</div>
                              ) : null}
                              {r.latestPayment.motif ? <div>Motif : {r.latestPayment.motif}</div> : null}
                              {(r.latestPayment.description ?? r.latestPayment.note) ? (
                                <div className="line-clamp-2">{r.latestPayment.description ?? r.latestPayment.note}</div>
                              ) : null}
                            </div>
                          )}
                        </>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs text-slate-500">
                          {r.latestPayment.entryCount} ligne(s) d&apos;historique
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={pdfDownloadingId === r.id}
                          onClick={() => downloadPaymentPdf(r.id, r.firstName, r.lastName)}
                        >
                          {pdfDownloadingId === r.id ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          ) : (
                            <FileDown className="mr-2 h-4 w-4" />
                          )}
                          Récap PDF (tous les mois)
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
              <datalist id="payment-motifs">
                {PAYMENT_MOTIF_SUGGESTIONS.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
              {totalPages > 1 && (
                <div className="admin-table-footer mt-4">
                  <span>
                    Page {page} / {totalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Précédent
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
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

      <Card className="admin-data-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="w-5 h-5" />
            Historique des saisies ({yearMonth})
          </CardTitle>
          <CardDescription>Les enregistrements les plus récents pour le mois sélectionné.</CardDescription>
        </CardHeader>
        <CardContent>
          {historyLoading ? (
            <div className="flex items-center gap-2 text-slate-500 py-6">
              <Loader2 className="w-4 h-4 animate-spin" />
              Chargement…
            </div>
          ) : history.length === 0 ? (
            <p className="text-sm text-slate-500">Aucune saisie pour ce mois.</p>
          ) : (
            <ul className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
              {history.map((h) => (
                <li key={h.id} className="p-3 text-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                  <div>
                    <span className="font-medium text-slate-900">
                      {h.student.firstName} {h.student.lastName}
                    </span>
                    <span className="text-slate-500 mx-1">·</span>
                    <span className="text-slate-700">{formatDh(h.amount)}</span>
                    <span className="text-slate-500 text-xs ml-1">({paymentMethodLabel(h.paymentMethod)})</span>
                    {h.remise ? (
                      <span className="text-emerald-700 text-xs ml-1">· remise {formatDh(h.remise)}</span>
                    ) : null}
                    {h.motif ? <span className="block text-xs text-slate-600 mt-0.5">Motif : {h.motif}</span> : null}
                    {(h.description ?? h.note) ? (
                      <span className="block text-xs text-slate-500 mt-0.5">{h.description ?? h.note}</span>
                    ) : null}
                  </div>
                  <div className="text-xs text-slate-500 shrink-0">
                    {new Date(h.createdAt).toLocaleString("fr-FR")}
                    {h.recordedBy ? ` · ${h.recordedBy.name}` : ""}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
