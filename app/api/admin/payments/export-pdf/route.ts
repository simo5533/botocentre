/**
 * Export PDF récapitulatif paiements — tous les élèves
 * GET — admin authentifié
 */

import { type NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { requireAdmin } from "@/lib/admin-auth"
import { errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { fetchPaymentsRecap } from "@/lib/payments-recap"
import {
  buildPaymentsRecapPdfBytes,
  safePaymentsRecapPdfFilename,
} from "@/lib/payments-recap-pdf"
import {
  PRISMA_MIGRATE_DEPLOY_HINT,
  prismaErrorIndicatesPendingMigration,
} from "@/lib/prisma-migrate-hint"

export const runtime = "nodejs"

const YEAR_MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

const querySchema = z.object({
  yearMonth: z.string().regex(YEAR_MONTH, "Mois invalide (attendu : AAAA-MM)"),
  q: z.string().optional(),
})

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()

    const { searchParams } = req.nextUrl
    const parsed = querySchema.safeParse({
      yearMonth: searchParams.get("yearMonth") ?? "",
      q: searchParams.get("q") ?? undefined,
    })

    if (!parsed.success) {
      const first = parsed.error.errors[0]?.message ?? "Paramètres invalides"
      return errorResponse(first, 400, "VALIDATION_ERROR")
    }

    const data = await fetchPaymentsRecap(parsed.data.yearMonth, parsed.data.q)
    const pdfBytes = await buildPaymentsRecapPdfBytes(data)
    const filename = safePaymentsRecapPdfFilename(parsed.data.yearMonth)

    return new NextResponse(pdfBytes as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "Cache-Control": "no-store",
      },
    })
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error))
    logger.error("[admin/payments/export-pdf] GET", { error: err })
    const pending = prismaErrorIndicatesPendingMigration(error)
    const message = pending
      ? `Export PDF indisponible : table paiements absente.${PRISMA_MIGRATE_DEPLOY_HINT}`
      : "Erreur lors de la génération du PDF récapitulatif"
    return errorResponse(message, pending ? 503 : 500, pending ? "MIGRATION_REQUIRED" : undefined)
  }
}
