/**
 * Admin Garde Déjeuner — modifier / désactiver / supprimer une inscription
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

const patchBodySchema = z.object({
  startDate: z.string().optional(),
  monthlyFee: z.number().finite().min(0).max(999_999.99).optional(),
  active: z.boolean().optional(),
})

function parseStartDate(value: string): Date | null {
  const d = new Date(value.trim())
  if (Number.isNaN(d.getTime())) return null
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
}

type RouteContext = { params: Promise<{ id: string }> }

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    await requireAdmin()
    const { id: idParam } = await context.params
    const id = parseInt(idParam, 10)
    if (!Number.isFinite(id) || id < 1) {
      return errorResponse("Identifiant invalide", 400)
    }

    const body = await req.json()
    const parsed = patchBodySchema.safeParse(body)
    if (!parsed.success) {
      return errorResponse("Validation échouée", 400, "VALIDATION_ERROR")
    }

    const existing = await prisma.lunchGuardEnrollment.findUnique({ where: { id } })
    if (!existing) {
      return errorResponse("Inscription introuvable", 404, "NOT_FOUND")
    }

    const data: Prisma.LunchGuardEnrollmentUpdateInput = {}
    if (parsed.data.startDate !== undefined) {
      const startDate = parseStartDate(parsed.data.startDate)
      if (!startDate) return errorResponse("Date de début invalide", 400)
      data.startDate = startDate
    }
    if (parsed.data.monthlyFee !== undefined) {
      data.monthlyFee = new Prisma.Decimal(parsed.data.monthlyFee.toFixed(2))
    }
    if (parsed.data.active !== undefined) {
      data.active = parsed.data.active
    }

    const updated = await prisma.lunchGuardEnrollment.update({
      where: { id },
      data,
      include: {
        student: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            classe: { select: { id: true, name: true } },
          },
        },
      },
    })

    return successResponse({
      id: updated.id,
      studentId: updated.studentId,
      startDate: updated.startDate.toISOString().slice(0, 10),
      monthlyFee: updated.monthlyFee.toString(),
      active: updated.active,
      student: updated.student,
    })
  } catch (error) {
    logger.error("[admin/garde-dejeuner/[id]] PATCH", { error })
    if (prismaErrorIndicatesPendingMigration(error)) {
      return errorResponse(`Migration requise.${PRISMA_MIGRATE_DEPLOY_HINT}`, 503, "MIGRATION_REQUIRED")
    }
    return errorResponse("Erreur lors de la modification", 500)
  }
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  try {
    await requireAdmin()
    const { id: idParam } = await context.params
    const id = parseInt(idParam, 10)
    if (!Number.isFinite(id) || id < 1) {
      return errorResponse("Identifiant invalide", 400)
    }

    const existing = await prisma.lunchGuardEnrollment.findUnique({ where: { id } })
    if (!existing) {
      return errorResponse("Inscription introuvable", 404, "NOT_FOUND")
    }

    await prisma.lunchGuardEnrollment.delete({ where: { id } })

    return successResponse({ deleted: true, id })
  } catch (error) {
    logger.error("[admin/garde-dejeuner/[id]] DELETE", { error })
    if (prismaErrorIndicatesPendingMigration(error)) {
      return errorResponse(`Migration requise.${PRISMA_MIGRATE_DEPLOY_HINT}`, 503, "MIGRATION_REQUIRED")
    }
    return errorResponse("Erreur lors de la suppression", 500)
  }
}
