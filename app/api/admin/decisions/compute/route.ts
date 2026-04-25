/**
 * Admin – Calcul des décisions de fin d'année (passage / redoublement).
 * POST: utilise l'année scolaire définie en Admin → Paramètres (currentSchoolYear).
 * Pour chaque étudiant avec des notes validées S1 et S2 : moyenne annuelle (S1+S2)/2,
 * puis décision (< 10 redoublement, ≥ 10 passage). Étudiants avec un seul semestre ignorés.
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { computeFinAnneeDecisions } from "@/lib/admin-fin-annee"

export async function POST(_req: NextRequest) {
  try {
    await requireAdmin()
    const periodRow = await prisma.appConfig.findUnique({ where: { key: "currentPeriod" } })
    const currentPeriod = periodRow?.value ?? "1"
    if (currentPeriod !== "fin_annee") {
      return errorResponse(
        "La décision ne peut être calculée qu'après avoir défini la période sur « Fin d'année » dans Admin → Paramètres (Année scolaire, Période courante).",
        400
      )
    }

    const { schoolYear, processed, created, updated, skipped } = await computeFinAnneeDecisions(prisma)

    return successResponse({
      schoolYear,
      processed,
      created,
      updated,
      skipped,
      message: `Décisions calculées : ${created + updated} enregistrée(s), ${skipped} ignoré(s) (notes S1 et S2 requises pour la décision). Année ${schoolYear}.`,
    })
  } catch (e) {
    logger.error("[admin/decisions/compute] POST Error", { error: e })
    return errorResponse(e instanceof Error ? e.message : "Erreur lors du calcul des décisions", 500)
  }
}
