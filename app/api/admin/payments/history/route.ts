/**
 * Historique des saisies de paiements mensuels (toutes lignes, les plus récentes d’abord)
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { z } from "zod"

const YEAR_MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

const querySchema = z.object({
  studentId: z.coerce.number().int().positive().optional(),
  yearMonth: z.string().regex(YEAR_MONTH).optional(),
  limit: z.coerce.number().int().min(1).max(500).optional().default(80),
})

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()

    const { searchParams } = req.nextUrl
    const parsed = querySchema.safeParse({
      studentId: searchParams.get("studentId") ?? undefined,
      yearMonth: searchParams.get("yearMonth") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
    })

    if (!parsed.success) {
      const first = parsed.error.errors[0]?.message ?? "Paramètres invalides"
      return errorResponse(first, 400, "VALIDATION_ERROR")
    }

    const { studentId, yearMonth, limit } = parsed.data

    const entries = await prisma.studentMonthlyPaymentEntry.findMany({
      where: {
        ...(studentId != null ? { studentId } : {}),
        ...(yearMonth ? { yearMonth } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: limit,
      include: {
        student: { select: { id: true, firstName: true, lastName: true, email: true } },
        admin: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
    })

    const items = entries.map((e) => ({
      id: e.id,
      studentId: e.studentId,
      yearMonth: e.yearMonth,
      amount: e.amount.toString(),
      note: e.note,
      createdAt: e.createdAt.toISOString(),
      student: e.student,
      recordedBy: e.admin
        ? {
            id: e.admin.id,
            email: e.admin.email,
            name: [e.admin.firstName, e.admin.lastName].filter(Boolean).join(" ") || e.admin.email,
          }
        : null,
    }))

    return successResponse({ items })
  } catch (error) {
    logger.error("[admin/payments/history] GET", {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    return errorResponse("Erreur lors du chargement de l’historique", 500)
  }
}
