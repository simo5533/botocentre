/**
 * Admin – Tarifs cantine (lecture / écriture)
 * GET: prix jour et mois
 * PATCH: { priceDay?, priceMonth? }
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

const KEY_DAY = "canteenPriceDay"
const KEY_MONTH = "canteenPriceMonth"

export async function GET() {
  try {
    await requireAdmin()
    const [dayRow, monthRow] = await Promise.all([
      prisma.appConfig.findUnique({ where: { key: KEY_DAY } }),
      prisma.appConfig.findUnique({ where: { key: KEY_MONTH } }),
    ])
    const priceDay = dayRow?.value ? parseFloat(dayRow.value) : 0
    const priceMonth = monthRow?.value ? parseFloat(monthRow.value) : 0
    return successResponse({
      priceDay: isNaN(priceDay) ? 0 : priceDay,
      priceMonth: isNaN(priceMonth) ? 0 : priceMonth,
    })
  } catch (e) {
    logger.error("[admin/canteen/tariffs] GET Error", { error: e })
    return errorResponse("Erreur", 500)
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await requireAdmin()
    const body = await req.json().catch(() => ({}))
    if (typeof body.priceDay === "number" && body.priceDay >= 0) {
      await prisma.appConfig.upsert({
        where: { key: KEY_DAY },
        update: { value: String(body.priceDay) },
        create: { key: KEY_DAY, value: String(body.priceDay) },
      })
    }
    if (typeof body.priceMonth === "number" && body.priceMonth >= 0) {
      await prisma.appConfig.upsert({
        where: { key: KEY_MONTH },
        update: { value: String(body.priceMonth) },
        create: { key: KEY_MONTH, value: String(body.priceMonth) },
      })
    }
    const [dayRow, monthRow] = await Promise.all([
      prisma.appConfig.findUnique({ where: { key: KEY_DAY } }),
      prisma.appConfig.findUnique({ where: { key: KEY_MONTH } }),
    ])
    return successResponse({
      priceDay: dayRow?.value ? parseFloat(dayRow.value) : 0,
      priceMonth: monthRow?.value ? parseFloat(monthRow.value) : 0,
    })
  } catch (e) {
    logger.error("[admin/canteen/tariffs] PATCH Error", { error: e })
    return errorResponse("Erreur", 500)
  }
}
