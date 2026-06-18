/**
 * Récapitulatif paiements — tous les élèves pour un mois
 * GET — admin authentifié
 */

import { type NextRequest } from "next/server"
import { z } from "zod"
import { requireAdmin } from "@/lib/admin-auth"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { fetchPaymentsRecap } from "@/lib/payments-recap"
import {
  PRISMA_MIGRATE_DEPLOY_HINT,
  prismaErrorIndicatesPendingMigration,
} from "@/lib/prisma-migrate-hint"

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
    return successResponse(data)
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error))
    logger.error("[admin/payments/recap] GET", { error: err })
    const pending = prismaErrorIndicatesPendingMigration(error)
    const message = pending
      ? `Récapitulatif indisponible : table paiements absente.${PRISMA_MIGRATE_DEPLOY_HINT}`
      : process.env.NODE_ENV === "development"
        ? `Erreur récapitulatif : ${err.message}`
        : "Erreur lors du chargement du récapitulatif"
    return errorResponse(message, pending ? 503 : 500, pending ? "MIGRATION_REQUIRED" : undefined)
  }
}
