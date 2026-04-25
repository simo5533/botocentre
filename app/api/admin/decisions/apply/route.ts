/**
 * Admin – Appliquer les décisions (passage / redoublement) aux fiches étudiants.
 *
 * POST: body { schoolYear?: string }
 * - Met à jour Student.annee (+ filiere) selon StudentYearDecision.targetAnnee
 * - Réassigne classId vers une classe existante de l'année cible (la moins chargée)
 *
 * Note: ne réinitialise pas les notes ni les absences en masse.
 */

import { type NextRequest } from "next/server"
import { requireSuperAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { getCurrentSchoolYear } from "@/lib/school-year"
import { logger } from "@/lib/logger"
import { applyFinAnneeClassAssignments } from "@/lib/admin-fin-annee"

export async function POST(req: NextRequest) {
  try {
    await requireSuperAdmin()

    const body = await req.json().catch(() => ({}))
    const schoolYear =
      typeof body?.schoolYear === "string" && body.schoolYear.trim()
        ? body.schoolYear.trim()
        : await getCurrentSchoolYear(prisma)

    const { updatedStudents, schoolYear: sy } = await applyFinAnneeClassAssignments(prisma, schoolYear)

    if (updatedStudents === 0) {
      return successResponse({
        schoolYear: sy,
        updatedStudents: 0,
        message: "Aucune décision avec une classe cible (targetAnnee) pour cette année.",
      })
    }

    return successResponse({
      schoolYear: sy,
      updatedStudents,
      message: `Décisions appliquées: ${updatedStudents} étudiant(s) mis à jour.`,
    })
  } catch (e) {
    logger.error("[admin/decisions/apply] POST Error", { error: e })
    return errorResponse(e instanceof Error ? e.message : "Erreur lors de l'application des décisions", 500)
  }
}
