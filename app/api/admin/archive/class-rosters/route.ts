/**
 * Archivage des effectifs par classe pour une année scolaire (snapshots JSON).
 * POST { schoolYear: "2024-2025" } — toutes les classes ayant au moins un élève.
 * GET ?schoolYear=... — liste des archives (méta, sans le JSON complet).
 */

import { type NextRequest } from "next/server"
import { requireAdmin, requireSuperAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { isValidSchoolYear } from "@/lib/school-year"
import { archiveAllClassRostersForSchoolYear } from "@/lib/class-roster-archive"
import { logger } from "@/lib/logger"

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()
    const { searchParams } = new URL(req.url)
    const schoolYear = searchParams.get("schoolYear")?.trim() ?? ""
    if (!schoolYear || !isValidSchoolYear(schoolYear)) {
      return errorResponse("Paramètre schoolYear requis (format 2024-2025)", 400)
    }

    const rows = await prisma.classRosterArchive.findMany({
      where: { schoolYear },
      orderBy: [{ className: "asc" }],
      include: { _count: { select: { snapshots: true } } },
    })

    return successResponse({
      schoolYear,
      archives: rows.map((r) => ({
        id: r.id,
        classId: r.classId,
        className: r.className,
        classFiliere: r.classFiliere,
        classAnnee: r.classAnnee,
        studentCount: r._count.snapshots,
        archivedAt: r.archivedAt.toISOString(),
        hasClassContext: Boolean(r.classContextJson),
      })),
    })
  } catch (e) {
    logger.error("[admin/archive/class-rosters] GET", { error: e })
    return errorResponse(e instanceof Error ? e.message : "Erreur", 500)
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireSuperAdmin()
    const body = await req.json().catch(() => ({}))
    const schoolYear = typeof body?.schoolYear === "string" ? body.schoolYear.trim() : ""
    if (!schoolYear || !isValidSchoolYear(schoolYear)) {
      return errorResponse("Année scolaire invalide. Format attendu : 2024-2025", 400)
    }

    const summaries = await prisma.$transaction((tx) => archiveAllClassRostersForSchoolYear(tx, schoolYear))

    logger.info("[admin/archive/class-rosters] POST done", { schoolYear, classes: summaries.length })

    return successResponse({
      schoolYear,
      classesArchived: summaries.length,
      summaries,
      message:
        summaries.length === 0
          ? "Aucune classe avec élèves affectés à archiver."
          : `${summaries.length} classe(s) archivée(s) pour ${schoolYear}.`,
    })
  } catch (e) {
    logger.error("[admin/archive/class-rosters] POST", { error: e })
    return errorResponse(e instanceof Error ? e.message : "Erreur lors de l'archivage", 500)
  }
}
