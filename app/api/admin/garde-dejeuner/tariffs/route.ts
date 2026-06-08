/**
 * Admin – Tarif mensuel par défaut Garde Déjeuner
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { GARDE_DEJEUNER_DEFAULT_FEE_KEY } from "@/lib/garde-dejeuner/constants"

export async function GET() {
  try {
    await requireAdmin()
    const row = await prisma.appConfig.findUnique({ where: { key: GARDE_DEJEUNER_DEFAULT_FEE_KEY } })
    const fee = row?.value ? parseFloat(row.value) : 300
    return successResponse({ defaultMonthlyFee: Number.isFinite(fee) ? fee : 300 })
  } catch (e) {
    logger.error("[admin/garde-dejeuner/tariffs] GET", { error: e })
    return errorResponse("Erreur", 500)
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await requireAdmin()
    const body = await req.json().catch(() => ({}))
    if (typeof body.defaultMonthlyFee === "number" && body.defaultMonthlyFee >= 0) {
      await prisma.appConfig.upsert({
        where: { key: GARDE_DEJEUNER_DEFAULT_FEE_KEY },
        update: { value: String(body.defaultMonthlyFee) },
        create: { key: GARDE_DEJEUNER_DEFAULT_FEE_KEY, value: String(body.defaultMonthlyFee) },
      })
    }
    const row = await prisma.appConfig.findUnique({ where: { key: GARDE_DEJEUNER_DEFAULT_FEE_KEY } })
    const fee = row?.value ? parseFloat(row.value) : 300
    return successResponse({ defaultMonthlyFee: Number.isFinite(fee) ? fee : 300 })
  } catch (e) {
    logger.error("[admin/garde-dejeuner/tariffs] PATCH", { error: e })
    return errorResponse("Erreur", 500)
  }
}
