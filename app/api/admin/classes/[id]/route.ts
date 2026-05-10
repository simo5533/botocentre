/**
 * Admin Class by ID
 * PATCH: Update name/capacity
 * DELETE: Delete class (students.classId set to null)
 */

import { type NextRequest } from "next/server"
import { Prisma } from "@prisma/client"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { z } from "zod"
import { ANNEES_VALIDES, NIVEAUX, getNiveauForAnnee } from "@/lib/school-levels"

const updateClassSchema = z.object({
  name: z.string().min(1).optional(),
  filiere: z.enum(NIVEAUX).optional(),
  annee: z.enum(ANNEES_VALIDES as [string, ...string[]]).nullable().optional(),
  capacity: z.number().int().min(1).max(200).optional(),
  referenceMonthlyFee: z.union([z.number().finite().min(0).max(999_999.99), z.null()]).optional(),
})

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id: idParam } = await params
    const id = parseInt(idParam, 10)
    if (isNaN(id)) return errorResponse("ID invalide", 400)

    const classe = await prisma.classe.findUnique({
      where: { id },
      include: {
        students: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            filiere: true,
            annee: true,
          },
        },
      },
    })
    if (!classe) return errorResponse("Classe introuvable", 404)
    const { referenceMonthlyFee, ...rest } = classe
    return successResponse({
      ...rest,
      referenceMonthlyFee: referenceMonthlyFee != null ? referenceMonthlyFee.toString() : null,
    })
  } catch (error) {
    logger.error("[admin/classes/[id]] GET Error", { error })
    return errorResponse("Erreur lors de la récupération de la classe", 500)
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id: idParam } = await params
    const id = parseInt(idParam, 10)
    if (isNaN(id)) return errorResponse("ID invalide", 400)

    const body = await req.json()
    const parsed = updateClassSchema.safeParse(body)
    if (!parsed.success) {
      const msg = parsed.error.errors.map((e) => e.message).join("; ")
      return errorResponse(msg, 400)
    }

    if (parsed.data.name !== undefined) {
      const existing = await prisma.classe.findFirst({
        where: { name: parsed.data.name.trim(), id: { not: id } },
      })
      if (existing) return errorResponse("Une classe avec ce nom existe déjà", 409)
    }

    if (parsed.data.capacity !== undefined) {
      const current = await prisma.classe.findUnique({
        where: { id },
        include: { _count: { select: { students: true } } },
      })
      if (current && current._count.students > parsed.data.capacity) {
        return errorResponse(
          `La classe contient ${current._count.students} étudiants. La capacité ne peut pas être inférieure.`,
          400
        )
      }
    }

    const data: Record<string, unknown> = {}
    if (parsed.data.name !== undefined) data.name = parsed.data.name.trim()
    if (parsed.data.annee !== undefined) {
      data.annee = parsed.data.annee
      const levelFromAnnee = parsed.data.annee ? getNiveauForAnnee(parsed.data.annee) : null
      if (levelFromAnnee) data.filiere = levelFromAnnee
    } else if (parsed.data.filiere !== undefined) {
      data.filiere = parsed.data.filiere
    }
    if (parsed.data.capacity !== undefined) data.capacity = parsed.data.capacity
    if (parsed.data.referenceMonthlyFee !== undefined) {
      data.referenceMonthlyFee =
        parsed.data.referenceMonthlyFee === null
          ? null
          : new Prisma.Decimal(parsed.data.referenceMonthlyFee.toFixed(2))
    }

    const classe = await prisma.classe.update({
      where: { id },
      data,
    })
    const fee = classe.referenceMonthlyFee
    return successResponse({
      ...classe,
      referenceMonthlyFee: fee != null ? fee.toString() : null,
    })
  } catch (error) {
    logger.error("[admin/classes/[id]] PATCH Error", { error })
    return errorResponse("Erreur lors de la mise à jour de la classe", 500)
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id: idParam } = await params
    const id = parseInt(idParam, 10)
    if (isNaN(id)) return errorResponse("ID invalide", 400)

    await prisma.$transaction([
      prisma.moduleGradeConfig.deleteMany({ where: { classId: id } }),
      prisma.student.updateMany({ where: { classId: id }, data: { classId: null } }),
      prisma.classe.delete({ where: { id } }),
    ])
    return successResponse({ deleted: true })
  } catch (error) {
    logger.error("[admin/classes/[id]] DELETE Error", { error })
    return errorResponse("Erreur lors de la suppression de la classe", 500)
  }
}
