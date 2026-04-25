/**
 * Liste des absences (toutes classes ou filtrée par classe, par année)
 * GET: ?classId= & annee= & dateFrom= & dateTo= (optionnels)
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

import { NIVEAUX, TOUTES_ANNEES } from "@/lib/school-levels"
const ANNEES = TOUTES_ANNEES

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()

    const { searchParams } = req.nextUrl
    const classIdParam = searchParams.get("classId")
    const anneeParam = searchParams.get("annee") ?? undefined
    const filiereParam = searchParams.get("filiere")?.trim() ?? undefined
    const dateFrom = searchParams.get("dateFrom") ?? undefined
    const dateTo = searchParams.get("dateTo") ?? undefined

    const slotWhere: { classId?: number; classe?: { annee?: string; filiere?: string } } = {}
    if (classIdParam) {
      const classId = parseInt(classIdParam, 10)
      if (isNaN(classId)) return errorResponse("classId invalide", 400)
      slotWhere.classId = classId
    }
    const classeWhere: { annee?: string; filiere?: string } = {}
    if (anneeParam && ANNEES.includes(anneeParam)) {
      classeWhere.annee = anneeParam
    }
    if (filiereParam && (NIVEAUX as readonly string[]).includes(filiereParam)) {
      classeWhere.filiere = filiereParam
    }
    if (Object.keys(classeWhere).length > 0) {
      slotWhere.classe = classeWhere
    }

    const where: { slot: typeof slotWhere; date?: { gte?: string; lte?: string } } = {
      ...(Object.keys(slotWhere).length > 0 && { slot: slotWhere }),
    }
    if (dateFrom && /^\d{4}-\d{2}-\d{2}$/.test(dateFrom)) {
      where.date = { ...where.date, gte: dateFrom }
    }
    if (dateTo && /^\d{4}-\d{2}-\d{2}$/.test(dateTo)) {
      where.date = { ...where.date, lte: dateTo }
    }

    const absences = await prisma.classAbsence.findMany({
      where,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      include: {
        slot: {
          include: {
            classe: { select: { id: true, name: true, annee: true } },
          },
        },
        student: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    })

    return successResponse(absences)
  } catch (error) {
    logger.error("[admin/absences] GET Error", { error })
    return errorResponse("Erreur lors de la récupération des absences", 500)
  }
}
