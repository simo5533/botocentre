/**
 * Admin Garde Déjeuner — inscriptions et synthèse paiements
 * GET: liste + totaux payé / non payé pour le mois
 * POST: inscrire un élève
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
import {
  enrollmentAppliesToMonth,
  isValidYearMonth,
  defaultYearMonth,
  parseDecimal,
} from "@/lib/garde-dejeuner/utils"

const listQuerySchema = z.object({
  yearMonth: z
    .string()
    .optional()
    .refine((v) => !v || isValidYearMonth(v), "Mois invalide (AAAA-MM)"),
  q: z.string().optional(),
  status: z.enum(["all", "active", "inactive"]).optional().default("all"),
  classId: z.coerce.number().int().positive().optional(),
})

const postBodySchema = z.object({
  studentId: z.number().int().positive(),
  startDate: z.string().min(1, "Date de début requise"),
  monthlyFee: z.number().finite().min(0).max(999_999.99),
  active: z.boolean().optional().default(true),
})

function parseStartDate(value: string): Date | null {
  const d = new Date(value.trim())
  if (Number.isNaN(d.getTime())) return null
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
}

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()

    const { searchParams } = req.nextUrl
    const parsed = listQuerySchema.safeParse({
      yearMonth: searchParams.get("yearMonth") ?? undefined,
      q: searchParams.get("q") ?? undefined,
      status: searchParams.get("status") ?? undefined,
      classId: searchParams.get("classId") ?? undefined,
    })

    if (!parsed.success) {
      const first = parsed.error.errors[0]?.message ?? "Paramètres invalides"
      return errorResponse(first, 400, "VALIDATION_ERROR")
    }

    const yearMonth = parsed.data.yearMonth ?? defaultYearMonth()
    const { q, status, classId } = parsed.data

    const where: Prisma.LunchGuardEnrollmentWhereInput = {}
    if (status === "active") where.active = true
    if (status === "inactive") where.active = false

    const studentWhere: Prisma.StudentWhereInput = {}
    if (q?.trim()) {
      const term = q.trim()
      studentWhere.OR = [
        { email: { contains: term, mode: "insensitive" } },
        { firstName: { contains: term, mode: "insensitive" } },
        { lastName: { contains: term, mode: "insensitive" } },
      ]
    }
    if (classId) studentWhere.classId = classId
    if (Object.keys(studentWhere).length > 0) where.student = studentWhere

    const enrollments = await prisma.lunchGuardEnrollment.findMany({
      where,
      orderBy: [{ active: "desc" }, { startDate: "desc" }, { id: "desc" }],
      include: {
        student: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            filiere: true,
            annee: true,
            classe: { select: { id: true, name: true } },
          },
        },
      },
    })

    const studentIds = enrollments.map((e) => e.studentId)
    const paidByStudent = new Map<number, number>()

    if (studentIds.length > 0) {
      const payments = await prisma.lunchGuardPayment.groupBy({
        by: ["studentId"],
        where: { yearMonth, studentId: { in: studentIds } },
        _sum: { amount: true },
      })
      for (const p of payments) {
        paidByStudent.set(p.studentId, parseDecimal(p._sum.amount))
      }
    }

    let totalPaid = 0
    let totalUnpaid = 0

    const items = enrollments.map((e) => {
      const paid = paidByStudent.get(e.studentId) ?? 0
      const fee = parseDecimal(e.monthlyFee)
      const applies = enrollmentAppliesToMonth(e.startDate, yearMonth, e.active)
      const owed = applies ? fee : 0
      const unpaid = Math.max(0, owed - paid)

      totalPaid += paid
      totalUnpaid += unpaid

      return {
        id: e.id,
        studentId: e.studentId,
        startDate: e.startDate.toISOString().slice(0, 10),
        monthlyFee: fee.toFixed(2),
        active: e.active,
        createdAt: e.createdAt.toISOString(),
        student: {
          id: e.student.id,
          firstName: e.student.firstName,
          lastName: e.student.lastName,
          email: e.student.email,
          filiere: e.student.filiere,
          annee: e.student.annee,
          classe: e.student.classe,
        },
        payment: {
          yearMonth,
          paid: paid.toFixed(2),
          unpaid: unpaid.toFixed(2),
          owed: owed.toFixed(2),
        },
      }
    })

    const classes = await prisma.classe.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    })

    return successResponse({
      yearMonth,
      summary: {
        totalPaid: totalPaid.toFixed(2),
        totalUnpaid: totalUnpaid.toFixed(2),
        enrolledCount: enrollments.length,
        activeCount: enrollments.filter((e) => e.active).length,
      },
      items,
      classes,
    })
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error))
    logger.error("[admin/garde-dejeuner] GET", { error: err })
    if (prismaErrorIndicatesPendingMigration(error)) {
      return errorResponse(
        `Module Garde Déjeuner non disponible (migration requise).${PRISMA_MIGRATE_DEPLOY_HINT}`,
        503,
        "MIGRATION_REQUIRED"
      )
    }
    return errorResponse(
      process.env.NODE_ENV === "development" ? err.message : "Erreur lors du chargement",
      500
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin()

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

    const { studentId, monthlyFee, active } = parsed.data
    const startDate = parseStartDate(parsed.data.startDate)
    if (!startDate) {
      return errorResponse("Date de début invalide", 400, "VALIDATION_ERROR")
    }

    const student = await prisma.student.findUnique({
      where: { id: studentId },
      select: { id: true },
    })
    if (!student) {
      return errorResponse("Élève introuvable", 404, "STUDENT_NOT_FOUND")
    }

    const existing = await prisma.lunchGuardEnrollment.findUnique({
      where: { studentId },
      select: { id: true },
    })
    if (existing) {
      return errorResponse("Cet élève est déjà inscrit au service Garde Déjeuner", 409, "ALREADY_ENROLLED")
    }

    const created = await prisma.lunchGuardEnrollment.create({
      data: {
        studentId,
        startDate,
        monthlyFee: new Prisma.Decimal(monthlyFee.toFixed(2)),
        active,
      },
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

    return successResponse(
      {
        id: created.id,
        studentId: created.studentId,
        startDate: created.startDate.toISOString().slice(0, 10),
        monthlyFee: created.monthlyFee.toString(),
        active: created.active,
        student: created.student,
      },
      201
    )
  } catch (error) {
    logger.error("[admin/garde-dejeuner] POST", {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    if (prismaErrorIndicatesPendingMigration(error)) {
      return errorResponse(
        `Impossible d'inscrire l'élève (migration requise).${PRISMA_MIGRATE_DEPLOY_HINT}`,
        503,
        "MIGRATION_REQUIRED"
      )
    }
    return errorResponse("Erreur lors de l'inscription", 500)
  }
}
