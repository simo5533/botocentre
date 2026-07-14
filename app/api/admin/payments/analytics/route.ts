/**
 * GET — Analytics comptables Trésorerie (JSON)
 * ?yearMonth=YYYY-MM&q=
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { fetchTreasuryAnalytics } from "@/lib/treasury-analytics"

export const runtime = "nodejs"

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()
    const yearMonth = req.nextUrl.searchParams.get("yearMonth")?.trim() || ""
    if (!/^\d{4}-\d{2}$/.test(yearMonth)) {
      return errorResponse("yearMonth requis (format YYYY-MM)", 400)
    }
    const q = req.nextUrl.searchParams.get("q")?.trim() || undefined
    const data = await fetchTreasuryAnalytics(yearMonth, q)
    return successResponse(data)
  } catch (e) {
    logger.error("[admin/payments/analytics] GET", { error: e })
    return errorResponse("Impossible de charger les analytics tresorerie", 500)
  }
}
