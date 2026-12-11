import { occupiedSeats, rosterForClasses } from "@/lib/subjects/groups"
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
  subjectId: z.number().int().positive().nullable().optional(),
  weeklySessions: z.number().int().min(1).max(7).optional(),
  sessionMinutes: z.number().int().min(30).max(240).optional(),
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
    if (!classe) return errorResponse("Groupe introuvable", 404)
    const roster = await rosterForClasses([id])
    const studentDetails = await prisma.student.findMany({ where: { id: { in: roster.map(s => s.id) } }, select: { id: true, firstName: true, lastName: true, email: true, filiere: true, annee: true } })
    const { referenceMonthlyFee, ...rest } = classe
    return successResponse({
      ...rest,
      students: studentDetails,
      referenceMonthlyFee: referenceMonthlyFee != null ? referenceMonthlyFee.toString() : null,
    })
  } catch (error) {
    logger.error("[admin/classes/[id]] GET Error", { error })
    return errorResponse("Erreur lors de la récupération du groupe", 500)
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

    const original = await prisma.classe.findUnique({ where: { id }, include: { _count: { select: { subjectEnrollments: true, scheduleSlots: true, students: true } } } })
    if (!original) return errorResponse("Groupe introuvable", 404)
    if ((parsed.data.subjectId !== undefined && parsed.data.subjectId !== original.subjectId || parsed.data.annee !== undefined && parsed.data.annee !== original.annee) && (original._count.subjectEnrollments || original._count.scheduleSlots || original._count.students)) return errorResponse("Ce groupe est déjà utilisé. Créez un nouveau groupe pour changer de matière ou d'année.", 400)
    if (parsed.data.name !== undefined) {
      const existing = await prisma.classe.findFirst({
        where: { name: parsed.data.name.trim(), id: { not: id } },
      })
      if (existing) return errorResponse("Un groupe avec ce nom existe déjà", 409)
    }

    if (parsed.data.capacity !== undefined) {
      const current = await prisma.classe.findUnique({
        where: { id },
        include: { _count: { select: { students: true } } },
      })
      if (current && (await occupiedSeats(id)) > parsed.data.capacity) {
        return errorResponse(
          `Le groupe contient ${current._count.students} étudiants. La capacité ne peut pas être inférieure.`,
          400
        )
      }
    }

    const data: Record<string, unknown> = {}
    if (parsed.data.weeklySessions !== undefined) data.weeklySessions = parsed.data.weeklySessions
    if (parsed.data.sessionMinutes !== undefined) data.sessionMinutes = parsed.data.sessionMinutes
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
    if (parsed.data.subjectId !== undefined) {
      if (parsed.data.subjectId !== null) {
        const subject = await prisma.schoolSubject.findUnique({ where: { id: parsed.data.subjectId } })
        if (!subject || !subject.active || subject.archivedAt) {
          return errorResponse("Matière introuvable ou inactive", 400)
        }
      }
      data.subjectId = parsed.data.subjectId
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
    return errorResponse("Erreur lors de la mise à jour du groupe", 500)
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

    const used = await prisma.studentSubjectEnrollment.count({ where: { classId: id } })
    if (used) return errorResponse("Ce groupe possède des inscriptions : conservez-le pour préserver le suivi, puis transférez les inscriptions si nécessaire.", 409)
    await prisma.$transaction([
      prisma.moduleGradeConfig.deleteMany({ where: { classId: id } }),
      prisma.student.updateMany({ where: { classId: id }, data: { classId: null } }),
      prisma.classe.delete({ where: { id } }),
    ])
    return successResponse({ deleted: true })
  } catch (error) {
    logger.error("[admin/classes/[id]] DELETE Error", { error })
    return errorResponse("Erreur lors de la suppression du groupe", 500)
  }
}
