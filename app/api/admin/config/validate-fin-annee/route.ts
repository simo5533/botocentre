/**
 * Valider la fin d'année : calcul des passages (moyenne ≥ 10), affectation aux classes,
 * passage automatique à l'année scolaire suivante (ex. 2024-2025 → 2025-2026), Semestre 1,
 * réinitialisation des notes (nouvelle année). Réservé super admin.
 * Prérequis : période courante = fin_annee.
 */

import { type NextRequest } from "next/server"
import { requireSuperAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { getCurrentSchoolYear, nextSchoolYear } from "@/lib/school-year"
import { logger } from "@/lib/logger"
import { computeFinAnneeDecisions, applyFinAnneeClassAssignments } from "@/lib/admin-fin-annee"

export async function POST(_req: NextRequest) {
  try {
    await requireSuperAdmin()

    const periodRow = await prisma.appConfig.findUnique({ where: { key: "currentPeriod" } })
    if (periodRow?.value !== "fin_annee") {
      return errorResponse(
        "Définissez d’abord la période sur « Fin d’année (note globale) » dans Paramètres, enregistrez, puis lancez la validation.",
        400
      )
    }

    const yearBefore = await getCurrentSchoolYear(prisma)
    const newYear = nextSchoolYear(yearBefore)
    if (!newYear) {
      return errorResponse("Année scolaire en cours invalide. Format attendu : 2024-2025 (deux années consécutives).", 400)
    }

    const computeResult = await computeFinAnneeDecisions(prisma)
    const applyResult = await applyFinAnneeClassAssignments(prisma, yearBefore)

    await prisma.$transaction(async (tx) => {
      await tx.appConfig.upsert({
        where: { key: "currentSchoolYear" },
        update: { value: newYear },
        create: { key: "currentSchoolYear", value: newYear },
      })
      await tx.appConfig.upsert({
        where: { key: "currentPeriod" },
        update: { value: "1" },
        create: { key: "currentPeriod", value: "1" },
      })
      await tx.studentGrade.deleteMany({})
    })

    return successResponse({
      previousSchoolYear: yearBefore,
      newSchoolYear: newYear,
      processed: computeResult.processed,
      decisionsCreated: computeResult.created,
      decisionsUpdated: computeResult.updated,
      skippedNoBothSemesters: computeResult.skipped,
      classAssignments: applyResult.updatedStudents,
      message: `Fin d’année validée pour ${yearBefore} : promotions / redoublements enregistrés, affectations mises à jour, année scolaire ${newYear} (Semestre 1), notes remises à zéro pour la nouvelle année.`,
    })
  } catch (e) {
    logger.error("[admin/config/validate-fin-annee] Error", { error: e })
    return errorResponse(e instanceof Error ? e.message : "Erreur lors de la validation de fin d’année", 500)
  }
}
