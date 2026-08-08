/**
 * Bot comptable Trésorerie — tableau de bord style Power BI / Tableau + export PDF.
 */

"use client"

import { useCallback, useEffect, useState } from "react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { Bot, FileDown, Loader2, RefreshCw, Sparkles } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/frontend/components/ui/card"

type AnalyticsPayload = {
  yearMonth: string
  generatedAt: string
  kpis: {
    studentCount: number
    paidThisMonthCount: number
    unpaidThisMonthCount: number
    collectionRatePct: number
    monthTotalAmount: number
    monthTotalRemise: number
    monthNetAmount: number
    lifetimeTotalAmount: number
    lifetimeTotalRemise: number
    lifetimeNetAmount: number
    avgPaidPerStudent: number
    entriesThisMonth: number
  }
  byMethod: Array<{ method: string; label: string; amount: number; count: number; sharePct: number }>
  byClass: Array<{
    name: string
    studentCount: number
    paidCount: number
    unpaidCount: number
    monthAmount: number
    collectionRatePct: number
  }>
  monthlyTrend: Array<{ yearMonth: string; amount: number; remise: number; entries: number }>
  topDebtors: Array<{ id: number; name: string; classe: string; referenceFee: number | null }>
  insights: string[]
}

const PIE_COLORS = ["#1D6FFF", "#0D9F7A", "#E67A2E", "#7C4DFF", "#E04080", "#0891B2"]

function formatDh(n: number): string {
  return `${n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DH`
}

function shortYm(ym: string): string {
  const m = ym.match(/^(\d{4})-(\d{2})$/)
  if (!m) return ym
  return `${m[2]}/${m[1].slice(2)}`
}

type Props = {
  yearMonth: string
  search?: string
}

export function TreasuryAnalyticsBot({ yearMonth, search = "" }: Props) {
  const [data, setData] = useState<AnalyticsPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pdfLoading, setPdfLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({
        yearMonth,
        ...(search.trim() ? { q: search.trim() } : {}),
      })
      const res = await fetch(`/api/admin/payments/analytics?${params}`, { credentials: "include" })
      const json = await res.json()
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Chargement analytics impossible")
      }
      setData(json.data)
    } catch (e) {
      setData(null)
      setError(e instanceof Error ? e.message : "Erreur analytics")
    } finally {
      setLoading(false)
    }
  }, [yearMonth, search])

  useEffect(() => {
    load()
  }, [load])

  const downloadPdf = async () => {
    setPdfLoading(true)
    try {
      const params = new URLSearchParams({
        yearMonth,
        ...(search.trim() ? { q: search.trim() } : {}),
      })
      const res = await fetch(`/api/admin/payments/analytics-pdf?${params}`, { credentials: "include" })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error((err as { error?: string }).error || "Export PDF impossible")
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `tresorerie-dashboard-${yearMonth}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export PDF impossible")
    } finally {
      setPdfLoading(false)
    }
  }

  return (
    <Card className="admin-data-card overflow-hidden border-blue-100/80">
      <CardHeader className="gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2 text-base">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-md">
              <Bot className="h-5 w-5" />
            </span>
            Bot comptable — tableau de bord
          </CardTitle>
          <CardDescription>
            Indicateurs, diagrammes et analyse automatiques des paiements (style Power BI / Tableau). Export PDF du rapport.
          </CardDescription>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" className="gap-2" onClick={load} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            Actualiser
          </Button>
          <Button type="button" size="sm" className="gap-2" onClick={downloadPdf} disabled={pdfLoading || !data}>
            {pdfLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
            Rapport PDF
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {error && <p className="text-sm text-red-600">{error}</p>}
        {loading && !data ? (
          <p className="flex items-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Calcul des indicateurs…
          </p>
        ) : data ? (
          <>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {[
                { label: "Élèves", value: String(data.kpis.studentCount) },
                { label: "Payés", value: String(data.kpis.paidThisMonthCount) },
                { label: "Non payés", value: String(data.kpis.unpaidThisMonthCount) },
                { label: "Taux", value: `${data.kpis.collectionRatePct.toFixed(1)}%` },
                { label: "Net mois", value: formatDh(data.kpis.monthNetAmount) },
                { label: "Cumul net", value: formatDh(data.kpis.lifetimeNetAmount) },
              ].map((k) => (
                <div
                  key={k.label}
                  className="rounded-2xl border border-white/80 bg-gradient-to-br from-white to-blue-50/90 px-3 py-3 shadow-sm"
                >
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{k.label}</p>
                  <p className="mt-1 text-sm font-bold text-[#102A63] tabular-nums">{k.value}</p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50/80 to-white p-4 shadow-sm">
              <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#102A63]">
                <Sparkles className="h-4 w-4 text-violet-600" />
                Analyse du bot
              </p>
              <ul className="space-y-1.5 text-sm text-slate-700">
                {data.insights.map((line) => (
                  <li key={line} className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-500" aria-hidden />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-100 bg-white/90 p-3 shadow-sm">
                <p className="mb-2 text-sm font-semibold text-[#102A63]">Tendance 6 mois</p>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.monthlyTrend.map((t) => ({ ...t, label: shortYm(t.yearMonth) }))}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 10 }} width={56} />
                      <Tooltip formatter={(v) => formatDh(Number(v))} />
                      <Legend />
                      <Line type="monotone" dataKey="amount" name="Brut" stroke="#1D6FFF" strokeWidth={2.5} dot />
                      <Line type="monotone" dataKey="remise" name="Remises" stroke="#E67A2E" strokeWidth={2} dot />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-white/90 p-3 shadow-sm">
                <p className="mb-2 text-sm font-semibold text-[#102A63]">Modes de règlement</p>
                <div className="h-56 w-full">
                  {data.byMethod.length === 0 ? (
                    <p className="flex h-full items-center justify-center text-sm text-slate-500">Aucune opération</p>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data.byMethod}
                          dataKey="amount"
                          nameKey="label"
                          cx="50%"
                          cy="50%"
                          outerRadius={78}
                          label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                        >
                          {data.byMethod.map((entry, i) => (
                            <Cell key={entry.method} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v) => formatDh(Number(v))} />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-white/90 p-3 shadow-sm lg:col-span-2">
                <p className="mb-2 text-sm font-semibold text-[#102A63]">Encaissement par classe</p>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.byClass.slice(0, 10).map((c) => ({
                        name: c.name.length > 16 ? `${c.name.slice(0, 14)}…` : c.name,
                        amount: c.monthAmount,
                        taux: Number(c.collectionRatePct.toFixed(1)),
                      }))}
                      margin={{ top: 8, right: 8, left: 0, bottom: 48 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" interval={0} angle={-25} textAnchor="end" tick={{ fontSize: 10 }} height={60} />
                      <YAxis yAxisId="left" tick={{ fontSize: 10 }} width={52} />
                      <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10 }} width={40} domain={[0, 100]} />
                      <Tooltip />
                      <Legend />
                      <Bar yAxisId="left" dataKey="amount" name="Montant (DH)" fill="#1D6FFF" radius={[6, 6, 0, 0]} />
                      <Bar yAxisId="right" dataKey="taux" name="Taux %" fill="#0D9F7A" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {data.topDebtors.length > 0 && (
              <div className="-mx-5 w-[calc(100%+2.5rem)] space-y-1.5 sm:mx-0 sm:w-full">
                <p className="px-4 text-[10px] font-medium leading-4 text-slate-500 sm:px-0.5">
                  Extrait de la liste
                </p>
                <div className="w-full overflow-hidden border-y border-slate-300/80 bg-white sm:rounded-xl sm:border">
                  <table
                    aria-label="Élèves sans paiement"
                    className="w-full table-fixed border-separate border-spacing-0"
                  >
                    <colgroup>
                      <col className="w-[32%]" />
                      <col className="w-[52%]" />
                      <col className="w-[16%]" />
                    </colgroup>
                    <thead className="bg-[#EAF1F8]">
                      <tr>
                        <th
                          scope="col"
                          className="border-b border-r border-slate-300/80 px-1.5 py-2 text-left align-middle text-[10px] font-semibold leading-4 text-[#466787] sm:px-2 sm:text-[11px]"
                        >
                          Élève
                        </th>
                        <th
                          scope="col"
                          className="border-b border-r border-slate-300/80 px-1.5 py-2 text-left align-middle text-[10px] font-semibold leading-4 text-[#466787] sm:px-2 sm:text-[11px]"
                        >
                          Classe
                        </th>
                        <th
                          scope="col"
                          className="border-b border-slate-300/80 px-1 py-2 text-right align-middle text-[10px] font-semibold leading-4 text-[#466787] sm:px-1.5 sm:text-[11px]"
                        >
                          Frais réf.
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.topDebtors.map((d) => {
                        const studentName = d.name?.trim() ? d.name : ""
                        const classeLabel = d.classe?.trim() ? d.classe : ""
                        return (
                          <tr
                            key={d.id}
                            className="bg-white transition-colors even:bg-slate-50/45 hover:bg-blue-50/40"
                          >
                            <td className="min-w-0 border-b border-r border-slate-200 px-1.5 py-1.5 align-middle sm:px-2">
                              {studentName ? (
                                <span
                                  className="block min-w-0 truncate text-[11px] font-medium leading-4 text-slate-700 sm:text-xs"
                                  title={studentName}
                                >
                                  {studentName}
                                </span>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                            <td className="min-w-0 border-b border-r border-slate-200 px-1.5 py-1.5 align-middle sm:px-2">
                              {classeLabel ? (
                                <span
                                  className="line-clamp-2 break-words text-[10.5px] font-medium leading-[1.2] text-slate-600 sm:text-[11px]"
                                  title={classeLabel}
                                >
                                  {classeLabel}
                                </span>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                            <td className="border-b border-slate-200 px-1 py-1.5 text-right align-middle text-[11px] font-semibold tabular-nums text-slate-700 sm:px-1.5 sm:text-xs">
                              {d.referenceFee != null ? (
                                formatDh(d.referenceFee)
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        ) : null}
      </CardContent>
    </Card>
  )
}
