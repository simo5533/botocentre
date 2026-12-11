/**
 * Paiements mensuels (financement) — saisie manuelle par élève, conservée en historique.
 * GET: liste des élèves + dernier montant enregistré pour le mois choisi
 * POST: enregistre de nouvelles lignes (une par saisie, historique complet)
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
import { type PaymentMethodCode, paymentMethodValueSchema } from "@/lib/payment-methods"
import { getCurrentSchoolYear } from "@/lib/school-year"

const YEAR_MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

const listQuerySchema = z.object({
  yearMonth: z.string().regex(YEAR_MONTH, "Mois invalide (attendu : AAAA-MM)"),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(25),
  q: z.string().optional(),
})

const postBodySchema = z.object({
  yearMonth: z.string().regex(YEAR_MONTH, "Mois invalide"),
  entries: z
    .array(
      z.object({
        studentId: z.number().int().positive(),
        amount: z.number().finite().min(0).max(999_999.99),
        note: z.string().max(500).nullish(),
        remise: z.number().finite().min(0).max(999_999.99).nullish(),
        motif: z.string().max(200).nullish(),
        description: z.string().max(2000).nullish(),
        paymentMethod: paymentMethodValueSchema.optional(),
      })
    )
    .min(1, "Au moins une ligne est requise"),
})

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()

    const { searchParams } = req.nextUrl
    const parsed = listQuerySchema.safeParse({
      yearMonth: searchParams.get("yearMonth") ?? "",
      page: searchParams.get("page") ?? undefined,
      pageSize: searchParams.get("pageSize") ?? undefined,
      q: searchParams.get("q") ?? undefined,
    })

    if (!parsed.success) {
      const first = parsed.error.errors[0]?.message ?? "Paramètres invalides"
      return errorResponse(first, 400, "VALIDATION_ERROR")
    }

    const { yearMonth, page, pageSize, q } = parsed.data
    const skip = (page - 1) * pageSize

    const where: Prisma.StudentWhereInput = {}
    if (q?.trim()) {
      const term = q.trim()
      where.OR = [
        { email: { contains: term } },
        { firstName: { contains: term } },
        { lastName: { contains: term } },
      ]
    }

    const [total, students] = await Promise.all([
      prisma.student.count({ where }),
      prisma.student.findMany({
        where,
        orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
        skip,
        take: pageSize,
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          filiere: true,
          annee: true,
          inscriptionFee: true,
          inscriptionFeePaid: true,
          transportFee: true,
          transportFeePaid: true,
          classe: { select: { id: true, name: true, referenceMonthlyFee: true } },
        },
      }),
    ])

    const ids = students.map((s) => s.id)
    const latestByStudent = new Map<
      number,
      {
        amount: string
        createdAt: string
        note: string | null
        remise: string | null
        motif: string | null
        description: string | null
        paymentMethod: string | null
        entryCount: number
      }
    >()

    if (ids.length > 0) {
      const [allForMonth, counts] = await Promise.all([
        prisma.studentMonthlyPaymentEntry.findMany({
          where: { yearMonth, studentId: { in: ids } },
          orderBy: { createdAt: "desc" },
          select: {
            studentId: true,
            amount: true,
            createdAt: true,
            note: true,
            remise: true,
            motif: true,
            description: true,
            paymentMethod: true,
          },
        }),
        prisma.studentMonthlyPaymentEntry.groupBy({
          by: ["studentId"],
          where: { yearMonth, studentId: { in: ids } },
          _count: { id: true },
        }),
      ])

      const countMap = new Map(counts.map((c) => [c.studentId, c._count.id]))
      for (const row of allForMonth) {
        if (latestByStudent.has(row.studentId)) continue
        latestByStudent.set(row.studentId, {
          amount: row.amount.toString(),
          createdAt: row.createdAt.toISOString(),
          note: row.note,
          remise: row.remise != null ? row.remise.toString() : null,
          motif: row.motif,
          description: row.description,
          paymentMethod: row.paymentMethod ?? null,
          entryCount: countMap.get(row.studentId) ?? 0,
        })
      }
      for (const sid of ids) {
        if (!latestByStudent.has(sid)) {
          latestByStudent.set(sid, {
            amount: "",
            createdAt: "",
            note: null,
            remise: null,
            motif: null,
            description: null,
            paymentMethod: null,
            entryCount: countMap.get(sid) ?? 0,
          })
        }
      }
    }

    const schoolYear = await getCurrentSchoolYear(prisma)
    const subjectFeeByStudent = new Map<number, { total: number; lines: { subjectName: string; feeAmount: string }[] }>()
    if (ids.length > 0) {
      const subjectRows = await prisma.studentSubjectEnrollment.findMany({
        where: { studentId: { in: ids }, schoolYear, status: "ACTIVE" },
        select: { studentId: true, feeAmount: true, subject: { select: { name: true } } },
      })
      for (const row of subjectRows) {
        const current = subjectFeeByStudent.get(row.studentId) ?? { total: 0, lines: [] }
        current.total += Number(row.feeAmount)
        current.lines.push({ subjectName: row.subject.name, feeAmount: row.feeAmount.toString() })
        subjectFeeByStudent.set(row.studentId, current)
      }
    }

    const items = students.map((s) => {
      const latest = latestByStudent.get(s.id)
      const refFee = s.classe?.referenceMonthlyFee
      const subjectFees = subjectFeeByStudent.get(s.id)
      return {
        id: s.id,
        firstName: s.firstName,
        lastName: s.lastName,
        email: s.email,
        filiere: s.filiere,
        annee: s.annee,
        inscriptionFee: s.inscriptionFee != null ? s.inscriptionFee.toString() : null,
        inscriptionFeePaid: s.inscriptionFeePaid,
        transportFee: s.transportFee != null ? s.transportFee.toString() : null,
        transportFeePaid: s.transportFeePaid,
        classe: s.classe
          ? {
              id: s.classe.id,
              name: s.classe.name,
              referenceMonthlyFee: refFee != null ? refFee.toString() : null,
            }
          : null,
        subjectMonthlyTotal: subjectFees && subjectFees.lines.length > 0 ? subjectFees.total.toFixed(2) : null,
        subjectEnrollments: subjectFees?.lines ?? [],
        latestPayment: latest
          ? {
              amount: latest.amount,
              createdAt: latest.createdAt || null,
              note: latest.note,
              remise: latest.remise,
              motif: latest.motif,
              description: latest.description,
              paymentMethod: latest.paymentMethod,
              entryCount: latest.entryCount,
            }
          : {
              amount: "",
              createdAt: null,
              note: null,
              remise: null,
              motif: null,
              description: null,
              paymentMethod: null,
              entryCount: 0,
            },
      }
    })

    return successResponse({
      items,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
      yearMonth,
    })
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error))
    logger.error("[admin/payments/month] GET", { error: err })
    const pending = prismaErrorIndicatesPendingMigration(error)
    const message = pending
      ? `La table des paiements mensuels est absente ou incomplète.${PRISMA_MIGRATE_DEPLOY_HINT}`
      : process.env.NODE_ENV === "development"
        ? `Erreur lors du chargement des paiements : ${err.message}`
        : "Erreur lors du chargement des paiements"
    return errorResponse(message, pending ? 503 : 500, pending ? "MIGRATION_REQUIRED" : undefined)
  }
}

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

    const { yearMonth, entries } = parsed.data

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

    const managed = await prisma.studentSubjectEnrollment.count({ where: { studentId: { in: studentIds } } })
    if (managed) return errorResponse("Pour les inscriptions matières, utilisez les échéances du centre en haut de cette page afin de calculer le solde et générer le reçu.", 400)
    const defaultMethod: PaymentMethodCode = "CASH"
    const schoolYear = await getCurrentSchoolYear(prisma)
    const activeEnrollments = await prisma.studentSubjectEnrollment.findMany({
      where: { studentId: { in: studentIds }, status: "ACTIVE", schoolYear },
      select: { id: true, studentId: true },
    })
    const enrollmentIdsByStudent = new Map<number, number[]>()
    for (const row of activeEnrollments) {
      const list = enrollmentIdsByStudent.get(row.studentId) ?? []
      list.push(row.id)
      enrollmentIdsByStudent.set(row.studentId, list)
    }

    const created = await prisma.$transaction(
      entries.map((e) =>
        prisma.studentMonthlyPaymentEntry.create({
          data: {
            studentId: e.studentId,
            yearMonth,
            amount: new Prisma.Decimal(e.amount.toFixed(2)),
            paymentMethod: e.paymentMethod ?? defaultMethod,
            note: e.note?.trim() ? e.note.trim() : null,
            remise:
              e.remise != null && Number.isFinite(e.remise) && e.remise > 0
                ? new Prisma.Decimal(e.remise.toFixed(2))
                : null,
            motif: e.motif?.trim() ? e.motif.trim() : null,
            description: e.description?.trim()
              ? e.description.trim()
              : e.note?.trim()
                ? e.note.trim()
                : null,
            adminId: admin.adminId,
            subjectEnrollmentId: (() => {
              const only = enrollmentIdsByStudent.get(e.studentId)
              return only && only.length === 1 ? only[0] : null
            })(),
          },
          select: {
            id: true,
            studentId: true,
            yearMonth: true,
            amount: true,
            paymentMethod: true,
            note: true,
            remise: true,
            motif: true,
            description: true,
            createdAt: true,
          },
        })
      )
    )

    logger.info("[admin/payments/month] POST", {
      yearMonth,
      count: created.length,
      adminId: admin.adminId,
    })

    return successResponse(
      {
        created: created.map((c) => ({
          ...c,
          amount: c.amount.toString(),
          remise: c.remise != null ? c.remise.toString() : null,
          createdAt: c.createdAt.toISOString(),
          paymentMethod: c.paymentMethod,
        })),
      },
      201
    )
  } catch (error) {
    logger.error("[admin/payments/month] POST", {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    const err = error instanceof Error ? error : new Error(String(error))
    if (prismaErrorIndicatesPendingMigration(error)) {
      return errorResponse(
        `Impossible d’enregistrer les paiements : schéma base incomplet.${PRISMA_MIGRATE_DEPLOY_HINT}`,
        503,
        "MIGRATION_REQUIRED"
      )
    }
    return errorResponse(
      process.env.NODE_ENV === "development"
        ? `Erreur lors de l’enregistrement des paiements : ${err.message}`
        : "Erreur lors de l’enregistrement des paiements",
      500
    )
  }
}
