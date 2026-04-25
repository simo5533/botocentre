/**
 * Étudiant – Tarifs cantine (lecture seule)
 */

import { requireAuth } from "@/lib/auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

const KEY_DAY = "canteenPriceDay"
const KEY_MONTH = "canteenPriceMonth"

export async function GET() {
  try {
    await requireAuth()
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
    logger.error("[canteen/tariffs] GET Error", { error: e })
    return errorResponse("Erreur", 500)
  }
}
