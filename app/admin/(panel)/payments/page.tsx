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
import { PAYMENT_MOTIF_SUGGESTIONS } from "@/lib/payment-motifs"
import { PageHeader, AdminFilterPanel, AdminFilterField, AdminSearchInput } from "@/frontend/components/admin-ui"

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
    remise: string | null
    motif: string | null
    description: string | null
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
        const rDraft: Record<number, string> = {}
        const motifD: Record<number, string> = {}
        const descD: Record<number, string> = {}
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
          rDraft[r.id] = r.latestPayment.remise ? String(r.latestPayment.remise).replace(",", ".") : ""
          motifD[r.id] = r.latestPayment.motif ?? ""
          descD[r.id] = r.latestPayment.description ?? r.latestPayment.note ?? ""
        }
        setAmountDraft(draft)
        setMethodDraft(mDraft)
        setRemiseDraft(rDraft)
        setMotifDraft(motifD)
        setDescriptionDraft(descD)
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
      <PageHeader
        title="Paiements & financement"
        subtitle="Saisissez les montants mensuels (MAD) par élève, une remise ou un motif si besoin. Les montants vides sont préremplis avec le tarif de référence de la classe."
      />

      <AdminFilterPanel>
        <AdminFilterField label="Mois à traiter">
          <Input
            id="yearMonth"
            type="month"
            value={yearMonth}
            onChange={(e) => {
              setYearMonth(e.target.value)
              setPage(1)
            }}
            className="admin-filter-input max-w-xs"
          />
        </AdminFilterField>
        <AdminSearchInput
          value={search}
          onChange={(v) => { setSearch(v); setPage(1) }}
          placeholder="Nom, prénom ou email…"
        />
      </AdminFilterPanel>

      <div className="flex justify-end">
        <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={() => loadMonth()} disabled={loading}>
          {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
          Rafraîchir
        </Button>
      </div>

      {error && (
        <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-red-800 text-sm">{error}</div>
      )}
      {saveMessage && (
        <div className="p-3 rounded-lg border border-blue-200 bg-blue-50 text-blue-900 text-sm">{saveMessage}</div>
      )}

      <Card className="admin-data-card">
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
              <div className="space-y-3 md:hidden">
                {rows.map((r) => (
                  <Card key={r.id} className="overflow-hidden rounded-xl border border-slate-200/90 shadow-sm">
                    <CardContent className="space-y-4 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900">
                            {r.firstName} {r.lastName}
                          </div>
                          <div className="truncate text-xs text-slate-500">{r.email}</div>
                          <div className="mt-1 text-xs text-slate-500">
                            {r.classe?.name ?? "—"} · {r.filiere} · {r.annee}
                          </div>
                          {r.classe?.referenceMonthlyFee ? (
                            <div className="mt-1 text-xs text-slate-500">
                              Réf. classe : {formatDh(r.classe.referenceMonthlyFee)}
                            </div>
                          ) : null}
                        </div>
                        <div className="text-right text-xs text-slate-500">
                          {r.latestPayment.createdAt
                            ? new Date(r.latestPayment.createdAt).toLocaleDateString("fr-FR")
                            : "Aucune saisie"}
                          {r.latestPayment.amount ? (
                            <div className="mt-1 font-medium text-slate-800">
                              Dernier : {formatDh(r.latestPayment.amount)}
                            </div>
                          ) : null}
                        </div>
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

                      <div className="text-right text-xs text-slate-500">
                        {r.latestPayment.entryCount} ligne(s) d&apos;historique
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <div className="hidden overflow-x-auto rounded-lg border border-slate-200 md:block">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50">
                      <th className="text-left p-3 font-medium text-slate-700">Élève</th>
                      <th className="text-left p-3 font-medium text-slate-700">Classe</th>
                      <th className="text-left p-3 font-medium text-slate-700 w-28">Montant (DH)</th>
                      <th className="text-left p-3 font-medium text-slate-700 w-24">Remise (DH)</th>
                      <th className="text-left p-3 font-medium text-slate-700 min-w-[7rem]">Motif</th>
                      <th className="text-left p-3 font-medium text-slate-700 min-w-[10rem]">Description</th>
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
                        </td>
                        <td className="p-3">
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
                        </td>
                        <td className="p-3">
                          <Input
                            type="text"
                            placeholder="Commentaire…"
                            className="h-9 min-w-[8rem]"
                            value={descriptionDraft[r.id] ?? ""}
                            onChange={(e) =>
                              setDescriptionDraft((prev) => ({ ...prev, [r.id]: e.target.value }))
                            }
                            aria-label={`Description pour ${r.firstName} ${r.lastName}`}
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
                          {r.latestPayment.remise ? (
                            <div className="text-emerald-700 mt-0.5">
                              Remise : {formatDh(r.latestPayment.remise)}
                            </div>
                          ) : null}
                          {r.latestPayment.motif ? (
                            <div className="text-slate-600 mt-0.5">Motif : {r.latestPayment.motif}</div>
                          ) : null}
                          {(r.latestPayment.description ?? r.latestPayment.note) ? (
                            <div className="text-slate-500 mt-0.5 line-clamp-2">
                              {r.latestPayment.description ?? r.latestPayment.note}
                            </div>
                          ) : null}
                        </td>
                        <td className="p-3 text-right text-slate-600">{r.latestPayment.entryCount} ligne(s)</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <datalist id="payment-motifs">
                {PAYMENT_MOTIF_SUGGESTIONS.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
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
