/**
 * Analytics comptables Trésorerie — agrégats type Power BI / Tableau.
 */

import { prisma } from "@/database/db"
import { paymentMethodLabel } from "@/lib/payment-methods"
import { fetchPaymentsRecap } from "@/lib/payments-recap"

export type TreasuryAnalytics = {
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
  byMethod: Array<{
    method: string
    label: string
    amount: number
    count: number
    sharePct: number
  }>
  byClass: Array<{
    name: string
    studentCount: number
    paidCount: number
    unpaidCount: number
    monthAmount: number
    collectionRatePct: number
  }>
  monthlyTrend: Array<{
    yearMonth: string
    amount: number
    remise: number
    entries: number
  }>
  topDebtors: Array<{
    id: number
    name: string
    classe: string
    referenceFee: number | null
  }>
  insights: string[]
}

function parseDec(v: { toString(): string } | null | undefined): number {
  if (v == null) return 0
  const n = parseFloat(v.toString().replace(",", "."))
  return Number.isFinite(n) ? n : 0
}

function shiftYearMonth(ym: string, delta: number): string {
  const m = ym.match(/^(\d{4})-(\d{2})$/)
  if (!m) return ym
  const d = new Date(Number(m[1]), Number(m[2]) - 1 + delta, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
}

function buildInsights(data: Omit<TreasuryAnalytics, "insights">): string[] {
  const { kpis, byMethod, byClass, monthlyTrend, topDebtors } = data
  const lines: string[] = []

  lines.push(
    `Taux d'encaissement du mois : ${kpis.collectionRatePct.toFixed(1)}% (${kpis.paidThisMonthCount}/${kpis.studentCount} élèves).`,
  )
  lines.push(
    `Encaissements nets du mois : ${kpis.monthNetAmount.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} DH (brut ${kpis.monthTotalAmount.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} − remises ${kpis.monthTotalRemise.toLocaleString("fr-FR", { minimumFractionDigits: 2 })}).`,
  )

  if (byMethod.length > 0) {
    const top = [...byMethod].sort((a, b) => b.amount - a.amount)[0]
    lines.push(
      `Mode de règlement dominant : ${top.label} (${top.sharePct.toFixed(0)}% des montants, ${top.count} opérations).`,
    )
  }

  const weakClass = [...byClass]
    .filter((c) => c.studentCount >= 1)
    .sort((a, b) => a.collectionRatePct - b.collectionRatePct)[0]
  if (weakClass && weakClass.collectionRatePct < 100) {
    lines.push(
      `Groupe à suivre : ${weakClass.name} — ${weakClass.collectionRatePct.toFixed(0)}% d'encaissement (${weakClass.unpaidCount} non payé(s)).`,
    )
  }

  if (monthlyTrend.length >= 2) {
    const prev = monthlyTrend[monthlyTrend.length - 2]
    const curr = monthlyTrend[monthlyTrend.length - 1]
    const delta = curr.amount - prev.amount
    const pct = prev.amount > 0 ? (delta / prev.amount) * 100 : 0
    lines.push(
      delta >= 0
        ? `Tendance : +${pct.toFixed(1)}% vs mois précédent (${delta.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} DH).`
        : `Tendance : ${pct.toFixed(1)}% vs mois précédent (${delta.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} DH).`,
    )
  }

  if (topDebtors.length > 0) {
    lines.push(
      `${topDebtors.length} élève(s) sans paiement ce mois — export PDF recommandé pour le suivi comptable.`,
    )
  } else {
    lines.push("Tous les élèves filtrés ont un paiement enregistré pour ce mois.")
  }

  lines.push(
    `Cumul historique net : ${kpis.lifetimeNetAmount.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} DH.`,
  )

  return lines
}

export async function fetchTreasuryAnalytics(
  yearMonth: string,
  q?: string,
): Promise<TreasuryAnalytics> {
  const recap = await fetchPaymentsRecap(yearMonth, q)
  const unpaid = recap.students.filter((s) => !s.monthPayment?.amount)
  const paidCount = recap.summary.paidThisMonthCount
  const studentCount = recap.summary.studentCount
  const monthNet = recap.summary.monthTotalAmount - recap.summary.monthTotalRemise
  const lifeNet = recap.summary.lifetimeTotalAmount - recap.summary.lifetimeTotalRemise

  const monthEntries = await prisma.studentMonthlyPaymentEntry.findMany({
    where: {
      yearMonth,
      ...(q?.trim()
        ? {
            student: {
              OR: [
                { email: { contains: q.trim() } },
                { firstName: { contains: q.trim() } },
                { lastName: { contains: q.trim() } },
              ],
            },
          }
        : {}),
    },
    select: {
      amount: true,
      paymentMethod: true,
    },
  })

  const methodMap = new Map<string, { amount: number; count: number }>()
  let methodTotal = 0
  for (const e of monthEntries) {
    const key = e.paymentMethod?.trim() || "OTHER"
    const amt = parseDec(e.amount)
    const cur = methodMap.get(key) ?? { amount: 0, count: 0 }
    cur.amount += amt
    cur.count += 1
    methodMap.set(key, cur)
    methodTotal += amt
  }
  const byMethod = Array.from(methodMap.entries())
    .map(([method, v]) => ({
      method,
      label: paymentMethodLabel(method),
      amount: v.amount,
      count: v.count,
      sharePct: methodTotal > 0 ? (v.amount / methodTotal) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount)

  const classMap = new Map<
    string,
    { studentCount: number; paidCount: number; monthAmount: number }
  >()
  for (const s of recap.students) {
    const name = s.classe?.name?.trim() || "Sans groupe"
    const cur = classMap.get(name) ?? { studentCount: 0, paidCount: 0, monthAmount: 0 }
    cur.studentCount += 1
    if (s.monthPayment?.amount) {
      cur.paidCount += 1
      cur.monthAmount += parseFloat(s.monthPayment.amount) || 0
    }
    classMap.set(name, cur)
  }
  const byClass = Array.from(classMap.entries())
    .map(([name, v]) => ({
      name,
      studentCount: v.studentCount,
      paidCount: v.paidCount,
      unpaidCount: v.studentCount - v.paidCount,
      monthAmount: v.monthAmount,
      collectionRatePct: v.studentCount > 0 ? (v.paidCount / v.studentCount) * 100 : 0,
    }))
    .sort((a, b) => b.monthAmount - a.monthAmount)

  const trendMonths = Array.from({ length: 6 }, (_, i) => shiftYearMonth(yearMonth, i - 5))
  const trendEntries = await prisma.studentMonthlyPaymentEntry.findMany({
    where: { yearMonth: { in: trendMonths } },
    select: { yearMonth: true, amount: true, remise: true },
  })
  const trendMap = new Map<string, { amount: number; remise: number; entries: number }>()
  for (const ym of trendMonths) {
    trendMap.set(ym, { amount: 0, remise: 0, entries: 0 })
  }
  for (const e of trendEntries) {
    const cur = trendMap.get(e.yearMonth) ?? { amount: 0, remise: 0, entries: 0 }
    cur.amount += parseDec(e.amount)
    cur.remise += parseDec(e.remise)
    cur.entries += 1
    trendMap.set(e.yearMonth, cur)
  }
  const monthlyTrend = trendMonths.map((ym) => {
    const v = trendMap.get(ym)!
    return { yearMonth: ym, amount: v.amount, remise: v.remise, entries: v.entries }
  })

  const topDebtors = unpaid.slice(0, 12).map((s) => ({
    id: s.id,
    name: `${s.firstName} ${s.lastName}`,
    classe: s.classe?.name ?? "—",
    referenceFee: s.classe?.referenceMonthlyFee
      ? parseFloat(s.classe.referenceMonthlyFee) || null
      : null,
  }))

  const base: Omit<TreasuryAnalytics, "insights"> = {
    yearMonth,
    generatedAt: new Date().toISOString(),
    kpis: {
      studentCount,
      paidThisMonthCount: paidCount,
      unpaidThisMonthCount: Math.max(0, studentCount - paidCount),
      collectionRatePct: studentCount > 0 ? (paidCount / studentCount) * 100 : 0,
      monthTotalAmount: recap.summary.monthTotalAmount,
      monthTotalRemise: recap.summary.monthTotalRemise,
      monthNetAmount: monthNet,
      lifetimeTotalAmount: recap.summary.lifetimeTotalAmount,
      lifetimeTotalRemise: recap.summary.lifetimeTotalRemise,
      lifetimeNetAmount: lifeNet,
      avgPaidPerStudent: paidCount > 0 ? recap.summary.monthTotalAmount / paidCount : 0,
      entriesThisMonth: monthEntries.length,
    },
    byMethod,
    byClass,
    monthlyTrend,
    topDebtors,
  }

  return { ...base, insights: buildInsights(base) }
}
