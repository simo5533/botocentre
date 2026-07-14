/**
 * GET — PDF tableau de bord comptable Trésorerie
 * ?yearMonth=YYYY-MM&q=
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { fetchTreasuryAnalytics } from "@/lib/treasury-analytics"
import { buildTreasuryAnalyticsPdf } from "@/lib/treasury-analytics-pdf"
import { pdfUint8ToBody } from "@/lib/pdf-response"

export const runtime = "nodejs"
export const maxDuration = 60

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()
    const yearMonth = req.nextUrl.searchParams.get("yearMonth")?.trim() || ""
    if (!/^\d{4}-\d{2}$/.test(yearMonth)) {
      return errorResponse("yearMonth requis (format YYYY-MM)", 400)
    }
    const q = req.nextUrl.searchParams.get("q")?.trim() || undefined
    const data = await fetchTreasuryAnalytics(yearMonth, q)
    const pdf = await buildTreasuryAnalyticsPdf(data)
    const filename = `tresorerie-dashboard-${yearMonth}.pdf`
    return new Response(pdfUint8ToBody(pdf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    })
  } catch (e) {
    logger.error("[admin/payments/analytics-pdf] GET", { error: e })
    return errorResponse("Impossible de generer le PDF tableau de bord", 500)
  }
}
