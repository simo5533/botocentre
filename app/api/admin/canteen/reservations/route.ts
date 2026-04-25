/**
 * Admin – Réservations cantine : comptage par jour et liste
 * GET: ?from=YYYY-MM-DD&to=YYYY-MM-DD → réservations groupées par date avec effectif
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()
    const fromParam = req.nextUrl.searchParams.get("from")
    const toParam = req.nextUrl.searchParams.get("to")
    const from = fromParam ? new Date(fromParam) : (() => { const d = new Date(); d.setDate(d.getDate() - 7); return d })()
    const to = toParam ? new Date(toParam) : (() => { const d = new Date(); d.setDate(d.getDate() + 14); return d })()
    if (isNaN(from.getTime()) || isNaN(to.getTime())) {
      return errorResponse("from et to doivent être des dates (YYYY-MM-DD)", 400)
    }
    const reservations = await prisma.canteenReservation.findMany({
      where: {
        mealDate: { gte: from, lte: to },
      },
      orderBy: { mealDate: "asc" },
      include: {
        student: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    })
    const byDate: Record<string, { count: number; items: typeof reservations }> = {}
    for (const r of reservations) {
      const key = r.mealDate.toISOString().slice(0, 10)
      if (!byDate[key]) byDate[key] = { count: 0, items: [] }
      byDate[key].count += 1
      byDate[key].items.push(r)
    }
    const summary = Object.entries(byDate).map(([date, data]) => ({
      date,
      count: data.count,
      students: data.items.map((i) => ({ id: i.student.id, firstName: i.student.firstName, lastName: i.student.lastName })),
    })).sort((a, b) => a.date.localeCompare(b.date))

    const byMonth: Record<string, { countReservations: number; countSubscriptions: number }> = {}
    for (const r of reservations) {
      const monthKey = r.mealDate.toISOString().slice(0, 7)
      if (!byMonth[monthKey]) byMonth[monthKey] = { countReservations: 0, countSubscriptions: 0 }
      byMonth[monthKey].countReservations += 1
    }
    const monthStart = from.getFullYear() * 12 + from.getMonth()
    const monthEnd = to.getFullYear() * 12 + to.getMonth()
    for (let m = monthStart; m <= monthEnd; m++) {
      const y = Math.floor(m / 12)
      const mo = (m % 12) + 1
      const monthKey = `${y}-${String(mo).padStart(2, "0")}`
      if (!byMonth[monthKey]) byMonth[monthKey] = { countReservations: 0, countSubscriptions: 0 }
    }
    const fromMonthStr = `${from.getFullYear()}-${String(from.getMonth() + 1).padStart(2, "0")}`
    const toMonthStr = `${to.getFullYear()}-${String(to.getMonth() + 1).padStart(2, "0")}`
    const subs = await prisma.canteenSubscription.findMany({
      where: { month: { gte: fromMonthStr, lte: toMonthStr } },
    })
    for (const s of subs) {
      if (!byMonth[s.month]) byMonth[s.month] = { countReservations: 0, countSubscriptions: 0 }
      byMonth[s.month].countSubscriptions += 1
    }
    const summaryByMonth = Object.entries(byMonth)
      .map(([month, data]) => ({ month, ...data }))
      .sort((a, b) => a.month.localeCompare(b.month))

    return successResponse({
      from: from.toISOString().slice(0, 10),
      to: to.toISOString().slice(0, 10),
      summary,
      summaryByMonth,
      totalReservations: reservations.length,
    })
  } catch (e) {
    logger.error("[admin/canteen/reservations] GET Error", { error: e })
    return errorResponse("Erreur lors de la récupération des réservations", 500)
  }
}
