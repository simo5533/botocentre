/**
 * Admin Garde Déjeuner — enregistrement des paiements mensuels
 * POST: { studentId, yearMonth, amount }
 */

import { type NextRequest } from "next/server"
import { Prisma } from "@prisma/client"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { z } from "zod"
import {
  PRISMA_MIGRATE_DEPLOY_HINT,
  prismaErrorIndicatesPendingMigration,
} from "@/lib/prisma-migrate-hint"
import { isValidYearMonth } from "@/lib/garde-dejeuner/utils"

const postBodySchema = z.object({
  studentId: z.number().int().positive(),
  yearMonth: z.string().refine(isValidYearMonth, "Mois invalide (AAAA-MM)"),
  amount: z.number().finite().min(0.01).max(999_999.99),
})

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin()

    const body = await req.json()
    const parsed = postBodySchema.safeParse(body)
    if (!parsed.success) {
      const fields: Record<string, string[]> = {}
      for (const err of parsed.error.errors) {
        const path = err.path.join(".")
        if (!fields[path]) fields[path] = []
        fields[path].push(err.message)
      }
      return errorResponse("Validation échouée", 400, "VALIDATION_ERROR", fields)
    }

    const { studentId, yearMonth, amount } = parsed.data

    const enrollment = await prisma.lunchGuardEnrollment.findUnique({
      where: { studentId },
      select: { id: true },
    })
    if (!enrollment) {
      return errorResponse("Élève non inscrit au Garde Déjeuner", 404, "NOT_ENROLLED")
    }

    const created = await prisma.lunchGuardPayment.create({
      data: {
        studentId,
        yearMonth,
        amount: new Prisma.Decimal(amount.toFixed(2)),
        adminId: admin.adminId,
      },
      select: {
        id: true,
        studentId: true,
        yearMonth: true,
        amount: true,
        createdAt: true,
      },
    })

    return successResponse(
      {
        ...created,
        amount: created.amount.toString(),
        createdAt: created.createdAt.toISOString(),
      },
      201
    )
  } catch (error) {
    logger.error("[admin/garde-dejeuner/payments] POST", { error })
    if (prismaErrorIndicatesPendingMigration(error)) {
      return errorResponse(`Migration requise.${PRISMA_MIGRATE_DEPLOY_HINT}`, 503, "MIGRATION_REQUIRED")
    }
    return errorResponse("Erreur lors de l'enregistrement du paiement", 500)
  }
}
