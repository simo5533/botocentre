/**
 * Admin – Liste des décisions de fin d'année.
 * GET: ?schoolYear= → liste des décisions (avec infos étudiant).
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { getCurrentSchoolYear } from "@/lib/school-year"
import { getNextClasses } from "@/lib/student-average"

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()
    const schoolYearParam = req.nextUrl.searchParams.get("schoolYear")
    const schoolYear = schoolYearParam?.trim() || (await getCurrentSchoolYear(prisma))

    const decisions = await prisma.studentYearDecision.findMany({
      where: { schoolYear },
      orderBy: [{ student: { lastName: "asc" } }, { student: { firstName: "asc" } }],
      include: {
        student: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            annee: true,
            filiere: true,
          },
        },
      },
    })

    const list = decisions.map((d) => ({
      id: d.id,
      studentId: d.studentId,
      schoolYear: d.schoolYear,
      decision: d.decision,
      average: d.average,
      targetAnnee: d.targetAnnee,
      pendingOrientationChoice: d.pendingOrientationChoice,
      student: d.student,
      possibleChoices: d.pendingOrientationChoice ? getNextClasses(d.student.annee) : null,
    }))

    return successResponse({ schoolYear, decisions: list })
  } catch (e) {
    logger.error("[admin/decisions] GET Error", { error: e })
    return errorResponse("Erreur lors de la récupération des décisions", 500)
  }
}
