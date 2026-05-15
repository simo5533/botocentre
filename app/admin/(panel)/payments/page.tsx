/**
 * Admin — Paiements / financement : montants mensuels par élève (historique conservé)
 */

"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { Banknote, Loader2, Save, Search, History } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"
import { Input } from "@/frontend/components/ui/input"
import { Label } from "@/frontend/components/ui/label"
import {
  type PaymentMethodCode,
  paymentMethodLabel,
  paymentMethodSelectOptions,
} from "@/lib/payment-methods"

type MonthRow = {
  id: number
  firstName: string
  lastName: string
  email: string
  filiere: string
  annee: string
  classe: { id: number; name: string; referenceMonthlyFee: string | null } | null
  latestPayment: {
    amount: string
    createdAt: string | null
    note: string | null
    paymentMethod: string | null
    entryCount: number
  }
}

type HistoryRow = {
  id: number
  studentId: number
  yearMonth: string
  amount: string
  paymentMethod: string | null
  note: string | null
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

export default function AdminPaymentsPage() {
  const [yearMonth, setYearMonth] = useState(defaultYearMonth)
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [rows, setRows] = useState<MonthRow[]>([])
  const [amountDraft, setAmountDraft] = useState<Record<number, string>>({})
  const [methodDraft, setMethodDraft] = useState<Record<number, PaymentMethodCode>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saveMessage, setSaveMessage] = useState<string | null>(null)
  const [history, setHistory] = useState<HistoryRow[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)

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
        const methodOptions = paymentMethodSelectOptions()
        const defaultMethod = methodOptions[0]?.value ?? "CASH"
        for (const r of items) {
          const ref = r.classe?.referenceMonthlyFee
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
        }
        setAmountDraft(draft)
        setMethodDraft(mDraft)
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
    const out: { studentId: number; amount: number; note: string | null; paymentMethod: PaymentMethodCode }[] = []
    for (const r of rows) {
      const raw = (amountDraft[r.id] ?? "").trim().replace(",", ".")
      if (raw === "") continue
      const amount = Number(raw)
      if (!Number.isFinite(amount) || amount < 0) continue
      out.push({
        studentId: r.id,
        amount,
        note: null,
        paymentMethod: methodDraft[r.id] ?? "CASH",
      })
    }
    return out
  }, [rows, amountDraft, methodDraft])

  const handleSave = async () => {
    if (pendingEntries.length === 0) {
      setSaveMessage("Saisissez au moins un montant (DH) pour un élève.")
      return
    }
    setSaving(true)
    setSaveMessage(null)
    setError(null)
    try {
      const res = await fetch("/api/admin/payments/month", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ yearMonth, entries: pendingEntries }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || "Enregistrement impossible")
        return
      }
      setSaveMessage(`${data.data?.created?.length ?? pendingEntries.length} ligne(s) ajoutée(s) à l’historique pour ${yearMonth}.`)
      await loadMonth()
      await loadHistory()
    } catch {
      setError("Erreur réseau")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="portal-title flex items-center gap-2">
            <Banknote className="w-7 h-7 text-slate-700" />
            Paiements & financement
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Saisissez les montants mensuels (MAD) par élève et le mode de règlement (espèces, chèque, virement). Les
            montants vides sont préremplis avec le tarif de référence de la classe lorsqu’il est défini (page Classes).
            Chaque enregistrement est conservé pour l’historique.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Mois à traiter</CardTitle>
          <CardDescription>
            Choisissez le mois facturé, recherchez un élève, saisissez les montants puis validez.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
          <div>
            <Label htmlFor="yearMonth">Mois</Label>
            <Input
              id="yearMonth"
              type="month"
              value={yearMonth}
              onChange={(e) => {
                setYearMonth(e.target.value)
                setPage(1)
              }}
              className="mt-1 w-44"
            />
          </div>
          <div className="flex-1 min-w-[200px] max-w-md">
            <Label htmlFor="q">Rechercher un élève</Label>
            <div className="relative mt-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                id="q"
                className="pl-9"
                placeholder="Nom, prénom ou email…"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
              />
            </div>
          </div>
          <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={() => loadMonth()} disabled={loading}>
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Rafraîchir"}
          </Button>
        </CardContent>
      </Card>

      {error && (
        <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-red-800 text-sm">{error}</div>
      )}
      {saveMessage && (
        <div className="p-3 rounded-lg border border-blue-200 bg-blue-50 text-blue-900 text-sm">{saveMessage}</div>
      )}

      <Card>
        <CardHeader className="flex flex-col gap-4 space-y-0 pb-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1 space-y-1.5">
            <CardTitle>Élèves — {yearMonth}</CardTitle>
            <CardDescription>
              Dernière saisie affichée ; un nouvel enregistrement ajoute une ligne d’historique (les montants précédents restent consultables).
            </CardDescription>
          </div>
          <Button
            type="button"
            className="w-full shrink-0 sm:w-auto"
            onClick={handleSave}
            disabled={saving || loading || pendingEntries.length === 0}
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
            Enregistrer les montants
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
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50">
                      <th className="text-left p-3 font-medium text-slate-700">Élève</th>
                      <th className="text-left p-3 font-medium text-slate-700">Classe</th>
                      <th className="text-left p-3 font-medium text-slate-700 w-36">Montant (DH)</th>
                      <th className="text-left p-3 font-medium text-slate-700 min-w-[9rem]">Règlement</th>
                      <th className="text-left p-3 font-medium text-slate-700">Dernière saisie</th>
                      <th className="text-right p-3 font-medium text-slate-700">Historique</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/80">
                        <td className="p-3">
                          <div className="font-medium text-slate-900">
                            {r.firstName} {r.lastName}
                          </div>
                          <div className="text-xs text-slate-500 truncate max-w-[220px]">{r.email}</div>
                        </td>
                        <td className="p-3 text-slate-600">
                          {r.classe?.name ?? "—"}
                          <div className="text-xs text-slate-400">
                            {r.filiere} · {r.annee}
                          </div>
                          {r.classe?.referenceMonthlyFee ? (
                            <div className="text-xs text-slate-500 mt-0.5">
                              Réf. classe : {formatDh(r.classe.referenceMonthlyFee)}
                            </div>
                          ) : null}
                        </td>
                        <td className="p-3">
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
                        </td>
                        <td className="p-3">
                          <select
                            className="h-9 w-full max-w-[11rem] rounded-md border border-slate-200 bg-white px-2 text-sm"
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
                        </td>
                        <td className="p-3 text-slate-600 text-xs">
                          {r.latestPayment.createdAt
                            ? new Date(r.latestPayment.createdAt).toLocaleString("fr-FR")
                            : "—"}
                          {r.latestPayment.amount ? (
                            <div className="text-slate-800 mt-0.5">Dernier : {formatDh(r.latestPayment.amount)}</div>
                          ) : null}
                          {r.latestPayment.paymentMethod ? (
                            <div className="text-slate-700 mt-0.5">
                              Mode : {paymentMethodLabel(r.latestPayment.paymentMethod)}
                            </div>
                          ) : null}
                        </td>
                        <td className="p-3 text-right text-slate-600">{r.latestPayment.entryCount} ligne(s)</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4 text-sm text-slate-600">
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

      <Card>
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
                    {h.note ? <span className="block text-xs text-slate-500 mt-0.5">{h.note}</span> : null}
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
