/**
 * Archivage de l’effectif d’une classe pour une année scolaire.
 * POST body: { schoolYear?: string } — défaut : année courante (AppConfig).
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { getCurrentSchoolYear, isValidSchoolYear } from "@/lib/school-year"
import { archiveClassRosterForYear } from "@/lib/class-roster-archive"
import { logger } from "@/lib/logger"

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin()
    const { id: idParam } = await params
    const classId = parseInt(idParam, 10)
    if (Number.isNaN(classId)) return errorResponse("Identifiant de groupe invalide", 400)

    const body = await req.json().catch(() => ({}))
    let schoolYear = typeof body?.schoolYear === "string" ? body.schoolYear.trim() : ""
    if (!schoolYear) schoolYear = await getCurrentSchoolYear(prisma)
    if (!isValidSchoolYear(schoolYear)) {
      return errorResponse("Année scolaire invalide. Format attendu : 2024-2025", 400)
    }

    const summary = await prisma.$transaction((tx) => archiveClassRosterForYear(tx, { schoolYear, classId }))

    if (!summary) {
      return errorResponse("Groupe introuvable ou aucun élève affecté à ce groupe.", 404)
    }

    logger.info("[admin/classes/archive-roster] POST", { classId, schoolYear })

    return successResponse({
      ...summary,
      schoolYear,
      message: `Archive créée pour « ${summary.className} » (${schoolYear}), ${summary.studentCount} élève(s).`,
    })
  } catch (e) {
    logger.error("[admin/classes/archive-roster] POST", { error: e })
    return errorResponse(e instanceof Error ? e.message : "Erreur lors de l'archivage", 500)
  }
}
