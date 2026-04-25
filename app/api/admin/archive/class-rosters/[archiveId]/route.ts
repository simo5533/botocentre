/**
 * Détail d'une archive d'effectif (contexte classe + une entrée JSON par élève).
 * GET — admin (consultation).
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ archiveId: string }> },
) {
  try {
    await requireAdmin()
    const { archiveId: raw } = await params
    const id = parseInt(raw, 10)
    if (Number.isNaN(id) || id < 1) return errorResponse("ID d'archive invalide", 400)

    const archive = await prisma.classRosterArchive.findUnique({
      where: { id },
      include: {
        snapshots: {
          orderBy: { identityEmail: "asc" },
        },
      },
    })
    if (!archive) return errorResponse("Archive introuvable", 404)

    let classContext: unknown = null
    if (archive.classContextJson) {
      try {
        classContext = JSON.parse(archive.classContextJson) as unknown
      } catch {
        classContext = archive.classContextJson
      }
    }

    const students = archive.snapshots.map((s) => {
      let snapshot: unknown
      try {
        snapshot = JSON.parse(s.snapshotJson) as unknown
      } catch {
        snapshot = s.snapshotJson
      }
      return {
        id: s.id,
        studentId: s.studentId,
        identityEmail: s.identityEmail,
        snapshot,
      }
    })

    return successResponse({
      archive: {
        id: archive.id,
        schoolYear: archive.schoolYear,
        classId: archive.classId,
        className: archive.className,
        classFiliere: archive.classFiliere,
        classAnnee: archive.classAnnee,
        classCapacity: archive.classCapacity,
        archivedAt: archive.archivedAt.toISOString(),
        classContext,
      },
      students,
    })
  } catch (e) {
    logger.error("[admin/archive/class-rosters/[archiveId]] GET", { error: e })
    return errorResponse(e instanceof Error ? e.message : "Erreur", 500)
  }
}
