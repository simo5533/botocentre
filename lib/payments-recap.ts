/**
 * Données récapitulatives paiements — tous les élèves pour un mois donné.
 */

import type { Prisma } from "@prisma/client"
import { prisma } from "@/database/db"

export type RecapStudentRow = {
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

export type PaymentsRecapData = {
  yearMonth: string
  summary: {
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
  students: RecapStudentRow[]
}

function parseDecimal(v: { toString(): string } | null | undefined): number {
  if (v == null) return 0
  const n = parseFloat(v.toString().replace(",", "."))
  return Number.isFinite(n) ? n : 0
}

export async function fetchPaymentsRecap(yearMonth: string, q?: string): Promise<PaymentsRecapData> {
  const where: Prisma.StudentWhereInput = {}
  if (q?.trim()) {
    const term = q.trim()
    where.OR = [
      { email: { contains: term } },
      { firstName: { contains: term } },
      { lastName: { contains: term } },
    ]
  }

  const students = await prisma.student.findMany({
    where,
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      filiere: true,
      annee: true,
      financialStatus: true,
      inscriptionFee: true,
      inscriptionFeePaid: true,
      transportFee: true,
      transportFeePaid: true,
      classe: { select: { name: true, referenceMonthlyFee: true } },
    },
  })

  const ids = students.map((s) => s.id)

  const latestByStudent = new Map<
    number,
    {
      amount: string
      remise: string | null
      paymentMethod: string | null
      entryCount: number
      latestAt: string | null
    }
  >()

  const lifetimeMap = new Map<
    number,
    { totalAmount: number; totalRemise: number; entryCount: number; months: Set<string> }
  >()

  if (ids.length > 0) {
    const [monthEntries, monthCounts, lifetimeAgg, monthKeys] = await Promise.all([
      prisma.studentMonthlyPaymentEntry.findMany({
        where: { yearMonth, studentId: { in: ids } },
        orderBy: { createdAt: "desc" },
        select: {
          studentId: true,
          amount: true,
          remise: true,
          paymentMethod: true,
          createdAt: true,
        },
      }),
      prisma.studentMonthlyPaymentEntry.groupBy({
        by: ["studentId"],
        where: { yearMonth, studentId: { in: ids } },
        _count: { id: true },
      }),
      prisma.studentMonthlyPaymentEntry.groupBy({
        by: ["studentId"],
        where: { studentId: { in: ids } },
        _sum: { amount: true, remise: true },
        _count: { id: true },
      }),
      prisma.studentMonthlyPaymentEntry.findMany({
        where: { studentId: { in: ids } },
        select: { studentId: true, yearMonth: true },
        distinct: ["studentId", "yearMonth"],
      }),
    ])

    const countMap = new Map(monthCounts.map((c) => [c.studentId, c._count.id]))

    for (const row of monthEntries) {
      if (latestByStudent.has(row.studentId)) continue
      latestByStudent.set(row.studentId, {
        amount: row.amount.toString(),
        remise: row.remise != null ? row.remise.toString() : null,
        paymentMethod: row.paymentMethod ?? null,
        entryCount: countMap.get(row.studentId) ?? 0,
        latestAt: row.createdAt.toISOString(),
      })
    }

    for (const agg of lifetimeAgg) {
      lifetimeMap.set(agg.studentId, {
        totalAmount: parseDecimal(agg._sum.amount),
        totalRemise: parseDecimal(agg._sum.remise),
        entryCount: agg._count.id,
        months: new Set<string>(),
      })
    }

    for (const mk of monthKeys) {
      const cur = lifetimeMap.get(mk.studentId) ?? {
        totalAmount: 0,
        totalRemise: 0,
        entryCount: 0,
        months: new Set<string>(),
      }
      cur.months.add(mk.yearMonth)
      lifetimeMap.set(mk.studentId, cur)
    }
  }

  let paidThisMonthCount = 0
  let monthTotalAmount = 0
  let monthTotalRemise = 0
  let lifetimeTotalAmount = 0
  let lifetimeTotalRemise = 0
  let inscriptionPaidCount = 0
  let transportPaidCount = 0
  let inscriptionFeesTotal = 0
  let transportFeesTotal = 0

  const rows: RecapStudentRow[] = students.map((s) => {
    const month = latestByStudent.get(s.id) ?? null
    const life = lifetimeMap.get(s.id)
    const refFee = s.classe?.referenceMonthlyFee
    const inscriptionFee = s.inscriptionFee != null ? s.inscriptionFee.toString() : null
    const transportFee = s.transportFee != null ? s.transportFee.toString() : null

    if (month?.amount) {
      paidThisMonthCount += 1
      monthTotalAmount += parseDecimal({ toString: () => month.amount })
      monthTotalRemise += parseDecimal({ toString: () => month.remise ?? "0" })
    }

    const lifeAmount = life?.totalAmount ?? 0
    const lifeRemise = life?.totalRemise ?? 0
    lifetimeTotalAmount += lifeAmount
    lifetimeTotalRemise += lifeRemise

    if (s.inscriptionFeePaid) inscriptionPaidCount += 1
    if (s.transportFeePaid) transportPaidCount += 1
    inscriptionFeesTotal += parseDecimal(s.inscriptionFee)
    transportFeesTotal += parseDecimal(s.transportFee)

    return {
      id: s.id,
      firstName: s.firstName,
      lastName: s.lastName,
      email: s.email,
      filiere: s.filiere,
      annee: s.annee,
      financialStatus: s.financialStatus,
      inscriptionFee,
      inscriptionFeePaid: s.inscriptionFeePaid,
      transportFee,
      transportFeePaid: s.transportFeePaid,
      classe: s.classe
        ? {
            name: s.classe.name,
            referenceMonthlyFee: refFee != null ? refFee.toString() : null,
          }
        : null,
      monthPayment: month,
      lifetime: {
        totalAmount: lifeAmount.toFixed(2),
        totalRemise: lifeRemise.toFixed(2),
        entryCount: life?.entryCount ?? 0,
        monthsCount: life?.months.size ?? 0,
      },
    }
  })

  return {
    yearMonth,
    summary: {
      studentCount: rows.length,
      paidThisMonthCount,
      monthTotalAmount,
      monthTotalRemise,
      lifetimeTotalAmount,
      lifetimeTotalRemise,
      inscriptionPaidCount,
      transportPaidCount,
      inscriptionFeesTotal,
      transportFeesTotal,
    },
    students: rows,
  }
}
