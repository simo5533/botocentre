/**
 * Étudiant – Enregistrer mon choix d'orientation (passage avec plusieurs options).
 * POST: body { targetAnnee } pour l'année scolaire en cours.
 */

import { type NextRequest } from "next/server"
import { requireAuth } from "@/lib/auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { getCurrentSchoolYear } from "@/lib/school-year"
import { getNextClasses } from "@/lib/student-average"
import { getNiveauForAnnee } from "@/lib/school-levels"

export async function POST(req: NextRequest) {
  try {
    const payload = await requireAuth()
    const studentId = payload.studentId
    if (!studentId) return errorResponse("Étudiant non authentifié", 401)

    const body = await req.json().catch(() => ({}))
    const targetAnnee = typeof body.targetAnnee === "string" ? body.targetAnnee.trim() : ""
    if (!targetAnnee) return errorResponse("targetAnnee est requis", 400)

    const schoolYear = await getCurrentSchoolYear(prisma)

    const decision = await prisma.studentYearDecision.findUnique({
      where: { studentId_schoolYear: { studentId, schoolYear } },
      include: {
        student: { select: { annee: true } },
      },
    })

    if (!decision) return errorResponse("Aucune décision de passage pour cette année", 404)
    if (!decision.pendingOrientationChoice) {
      return errorResponse("Vous n'êtes pas en attente de choix d'orientation", 400)
    }

    const allowed = getNextClasses(decision.student.annee)
    if (!allowed.includes(targetAnnee)) {
      return errorResponse(`Choix invalide. Options possibles : ${allowed.join(", ")}`, 400)
    }

    const niveau = getNiveauForAnnee(targetAnnee)
    await prisma.$transaction([
      prisma.studentYearDecision.update({
        where: { id: decision.id },
        data: { targetAnnee, pendingOrientationChoice: false },
      }),
      prisma.student.update({
        where: { id: studentId },
        data: {
          annee: targetAnnee,
          ...(niveau && { filiere: niveau }),
        },
      }),
    ])

    return successResponse({
      targetAnnee,
      message: `Votre orientation a été enregistrée : ${targetAnnee}`,
    })
  } catch (e) {
    logger.error("[decisions/choice] POST Error", { error: e })
    return errorResponse("Erreur lors de l'enregistrement du choix", 500)
  }
}
