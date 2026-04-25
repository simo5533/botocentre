/**
 * Étudiant – Réservations cantine
 * GET: mes réservations (optionnel ?from=&to=)
 * POST: réserver (body: { type: "day" | "month", mealDate?: "YYYY-MM-DD", month?: "YYYY-MM" })
 * - type day: mealDate requis, doit être au moins 24h à l'avance
 * - type month: month requis, crée l'abonnement ; les repas se réservent ensuite à la journée (toujours 24h à l'avance)
 */

import { type NextRequest } from "next/server"
import { requireAuth } from "@/lib/auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { getWeekStart, isAtLeast24hInAdvance } from "@/lib/canteen-utils"

export async function GET(req: NextRequest) {
  try {
    const payload = await requireAuth()
    const studentId = payload.studentId
    if (!studentId) return errorResponse("Non authentifié", 401)
    const fromParam = req.nextUrl.searchParams.get("from")
    const toParam = req.nextUrl.searchParams.get("to")
    const now = new Date()
    const defaultFrom = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const defaultTo = new Date(now.getFullYear(), now.getMonth() + 2, 0)
    const from = fromParam ? new Date(fromParam) : defaultFrom
    const to = toParam ? new Date(toParam) : defaultTo
    const fromStart = new Date(from)
    fromStart.setHours(0, 0, 0, 0)
    const toEnd = new Date(to)
    toEnd.setHours(23, 59, 59, 999)
    const list = await prisma.canteenReservation.findMany({
      where: { studentId, mealDate: { gte: fromStart, lte: toEnd } },
      orderBy: { mealDate: "asc" },
    })
    const subscriptions = await prisma.canteenSubscription.findMany({
      where: { studentId },
      orderBy: { month: "desc" },
      take: 12,
    })
    return successResponse({
      reservations: list.map((r) => ({
        id: r.id,
        mealDate: r.mealDate.toISOString().slice(0, 10),
        subscriptionId: r.subscriptionId,
      })),
      subscriptions: subscriptions.map((s) => ({ month: s.month, id: s.id })),
    })
  } catch (e) {
    logger.error("[canteen/reservations] GET Error", { error: e })
    return errorResponse("Erreur", 500)
  }
}

export async function POST(req: NextRequest) {
  try {
    const payload = await requireAuth()
    const studentId = payload.studentId
    if (!studentId) return errorResponse("Non authentifié", 401)
    const body = await req.json().catch(() => ({}))
    const type = body.type === "month" ? "month" : "day"
    if (type === "day") {
      const mealDateStr = typeof body.mealDate === "string" ? body.mealDate.trim() : ""
      if (!mealDateStr) return errorResponse("mealDate requis pour une réservation à la journée", 400)
      const mealDate = new Date(mealDateStr)
      mealDate.setHours(0, 0, 0, 0)
      if (isNaN(mealDate.getTime())) return errorResponse("mealDate invalide", 400)
      if (!isAtLeast24hInAdvance(mealDate)) {
        return errorResponse("La réservation à la journée doit être faite au moins 24 h à l'avance.", 400)
      }
      const monthKey = `${mealDate.getFullYear()}-${String(mealDate.getMonth() + 1).padStart(2, "0")}`
      const sub = await prisma.canteenSubscription.findUnique({
        where: { studentId_month: { studentId, month: monthKey } },
      })
      await prisma.canteenReservation.create({
        data: { studentId, mealDate, subscriptionId: sub?.id ?? undefined },
      })
      return successResponse({ type: "day", mealDate: mealDate.toISOString().slice(0, 10), message: "Réservation enregistrée." })
    }
    if (type === "month") {
      const monthStr = typeof body.month === "string" ? body.month.trim() : ""
      const match = /^\d{4}-\d{2}$/.exec(monthStr)
      if (!match) return errorResponse("month requis au format YYYY-MM pour l'abonnement mois", 400)
      await prisma.canteenSubscription.upsert({
        where: { studentId_month: { studentId, month: monthStr } },
        update: {},
        create: { studentId, month: monthStr },
      })
      return successResponse({ type: "month", month: monthStr, message: "Abonnement mois enregistré. Réservez chaque jour au moins 24 h à l'avance." })
    }
    return errorResponse("type invalide", 400)
  } catch (e: unknown) {
    const msg = e && typeof e === "object" && "message" in e && typeof (e as { message: string }).message === "string"
      ? (e as { message: string }).message
      : ""
    if (msg.includes("unique") || msg.includes("Unique")) {
      return errorResponse("Vous avez déjà une réservation pour cette date.", 400)
    }
    logger.error("[canteen/reservations] POST Error", { error: e })
    return errorResponse("Erreur lors de la réservation", 500)
  }
}
