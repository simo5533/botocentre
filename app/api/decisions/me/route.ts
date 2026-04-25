/**
 * Étudiant – Ma décision de fin d'année et choix d'orientation.
 * GET: décision pour l'année en cours (ou ?schoolYear=).
 */

import { type NextRequest } from "next/server"
import { requireAuth } from "@/lib/auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { getCurrentSchoolYear } from "@/lib/school-year"

export async function GET(req: NextRequest) {
  try {
    const payload = await requireAuth()
    const studentId = payload.studentId
    if (!studentId) return errorResponse("Étudiant non authentifié", 401)

    const schoolYearParam = req.nextUrl.searchParams.get("schoolYear")
    const schoolYear = schoolYearParam?.trim() || (await getCurrentSchoolYear(prisma))

    const decision = await prisma.studentYearDecision.findUnique({
      where: { studentId_schoolYear: { studentId, schoolYear } },
    })
    if (!decision) {
      return successResponse({
        schoolYear,
        hasDecision: false,
        decision: null,
      })
    }

    return successResponse({
      schoolYear,
      hasDecision: true,
      decision: {
        decision: decision.decision,
        average: decision.average,
        targetAnnee: decision.targetAnnee,
        pendingOrientationChoice: decision.pendingOrientationChoice,
      },
      // Option assignée par le système selon la note de la matière responsable ; pas de formulaire de choix affiché
      assignedOption: decision.targetAnnee ?? undefined,
    })
  } catch (e) {
    logger.error("[decisions/me] GET Error", { error: e })
    return errorResponse("Erreur lors de la récupération", 500)
  }
}
