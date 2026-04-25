/**
 * Admin – Enregistrer le choix d'orientation d'un élève (passage avec plusieurs options).
 * POST: body { studentId, schoolYear, targetAnnee } → met à jour la décision avec la classe choisie.
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { getNextClasses } from "@/lib/student-average"
import { getNiveauForAnnee } from "@/lib/school-levels"

export async function POST(req: NextRequest) {
  try {
    await requireAdmin()
    const body = await req.json().catch(() => ({}))
    const studentId = typeof body.studentId === "number" ? body.studentId : parseInt(String(body.studentId), 10)
    const schoolYear = typeof body.schoolYear === "string" ? body.schoolYear.trim() : ""
    const targetAnnee = typeof body.targetAnnee === "string" ? body.targetAnnee.trim() : ""

    if (!studentId || isNaN(studentId) || !schoolYear || !targetAnnee) {
      return errorResponse("studentId, schoolYear et targetAnnee sont requis", 400)
    }

    const decision = await prisma.studentYearDecision.findUnique({
      where: { studentId_schoolYear: { studentId, schoolYear } },
      include: {
        student: { select: { annee: true, firstName: true, lastName: true } },
      },
    })

    if (!decision) return errorResponse("Décision introuvable pour cet élève et cette année", 404)
    if (!decision.pendingOrientationChoice) {
      return errorResponse("Cet élève n'est pas en attente de choix d'orientation", 400)
    }

    const allowed = getNextClasses(decision.student.annee)
    if (!allowed.includes(targetAnnee)) {
      return errorResponse(`Choix invalide. Options : ${allowed.join(", ")}`, 400)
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
      studentId,
      schoolYear,
      targetAnnee,
      message: `Orientation enregistrée : ${targetAnnee}`,
    })
  } catch (e) {
    logger.error("[admin/decisions/choice] POST Error", { error: e })
    return errorResponse("Erreur lors de l'enregistrement du choix", 500)
  }
}
