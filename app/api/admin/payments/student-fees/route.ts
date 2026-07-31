/**
 * Frais d'inscription / transport par élève (trésorerie).
 * PATCH: met à jour montant + case payé pour un ou plusieurs élèves.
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

const feeAmountSchema = z.number().finite().min(0).max(999_999.99).nullish()

const patchBodySchema = z.object({
  entries: z
    .array(
      z.object({
        studentId: z.number().int().positive(),
        inscriptionFee: feeAmountSchema,
        inscriptionFeePaid: z.boolean().optional(),
        transportFee: feeAmountSchema,
        transportFeePaid: z.boolean().optional(),
      }),
    )
    .min(1, "Au moins une ligne est requise"),
})

function toDecimalOrNull(v: number | null | undefined): Prisma.Decimal | null {
  if (v == null || !Number.isFinite(v)) return null
  return new Prisma.Decimal(v.toFixed(2))
}

export async function PATCH(req: NextRequest) {
  try {
    await requireAdmin()

    const body = await req.json()
    const parsed = patchBodySchema.safeParse(body)
    if (!parsed.success) {
      const first = parsed.error.errors[0]?.message ?? "Validation échouée"
      return errorResponse(first, 400, "VALIDATION_ERROR")
    }

    const { entries } = parsed.data
    const studentIds = [...new Set(entries.map((e) => e.studentId))]
    const existing = await prisma.student.findMany({
      where: { id: { in: studentIds } },
      select: { id: true },
    })
    const validIds = new Set(existing.map((s) => s.id))
    const unknown = studentIds.filter((id) => !validIds.has(id))
    if (unknown.length > 0) {
      return errorResponse(`Élève(s) introuvable(s) : ${unknown.join(", ")}`, 400, "STUDENT_NOT_FOUND")
    }

    const updated = await prisma.$transaction(
      entries.map((e) => {
        const data: Prisma.StudentUpdateInput = {}
        if (e.inscriptionFee !== undefined) {
          data.inscriptionFee = toDecimalOrNull(e.inscriptionFee ?? null)
        }
        if (e.inscriptionFeePaid !== undefined) {
          data.inscriptionFeePaid = e.inscriptionFeePaid
        }
        if (e.transportFee !== undefined) {
          data.transportFee = toDecimalOrNull(e.transportFee ?? null)
        }
        if (e.transportFeePaid !== undefined) {
          data.transportFeePaid = e.transportFeePaid
        }
        return prisma.student.update({
          where: { id: e.studentId },
          data,
          select: {
            id: true,
            inscriptionFee: true,
            inscriptionFeePaid: true,
            transportFee: true,
            transportFeePaid: true,
          },
        })
      }),
    )

    logger.info("[admin/payments/student-fees] PATCH", { count: updated.length })

    return successResponse({
      updated: updated.map((s) => ({
        id: s.id,
        inscriptionFee: s.inscriptionFee != null ? s.inscriptionFee.toString() : null,
        inscriptionFeePaid: s.inscriptionFeePaid,
        transportFee: s.transportFee != null ? s.transportFee.toString() : null,
        transportFeePaid: s.transportFeePaid,
      })),
    })
  } catch (error) {
    logger.error("[admin/payments/student-fees] PATCH", {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    if (prismaErrorIndicatesPendingMigration(error)) {
      return errorResponse(
        `Impossible d’enregistrer les frais : schéma base incomplet.${PRISMA_MIGRATE_DEPLOY_HINT}`,
        503,
        "MIGRATION_REQUIRED",
      )
    }
    return errorResponse("Erreur lors de l’enregistrement des frais", 500)
  }
}
