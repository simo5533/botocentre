/**
 * Export Excel (.xlsx) d'une archive d'effectif : feuille « Classe » + feuille « Effectif » (une ligne par élève,
 * colonnes identité + blocs texte notes / absences / etc. + JSON complet).
 * GET — admin, téléchargement fichier.
 */

import { type NextRequest, NextResponse } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { buildClassArchiveXlsxBuffer, safeArchiveFilename } from "@/lib/archive-export-xlsx"

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ archiveId: string }> },
) {
  try {
    await requireAdmin()
    const { archiveId: raw } = await params
    const id = parseInt(raw, 10)
    if (Number.isNaN(id) || id < 1) {
      return errorResponse("ID d'archive invalide", 400)
    }

    const archive = await prisma.classRosterArchive.findUnique({
      where: { id },
      include: {
        snapshots: {
          orderBy: { identityEmail: "asc" },
        },
      },
    })
    if (!archive) {
      return errorResponse("Archive introuvable", 404)
    }

    const buffer = buildClassArchiveXlsxBuffer({
      archive: {
        id: archive.id,
        schoolYear: archive.schoolYear,
        classId: archive.classId,
        className: archive.className,
        classFiliere: archive.classFiliere,
        classAnnee: archive.classAnnee,
        classCapacity: archive.classCapacity,
        archivedAt: archive.archivedAt.toISOString(),
        classContextJson: archive.classContextJson,
      },
      snapshots: archive.snapshots.map((s) => ({
        studentId: s.studentId,
        identityEmail: s.identityEmail,
        snapshotJson: s.snapshotJson,
      })),
    })

    const filename = safeArchiveFilename(archive.className, archive.schoolYear)

    logger.info("[admin/archive/export-xlsx] GET", { archiveId: id, filename })

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "Cache-Control": "no-store",
      },
    })
  } catch (e) {
    logger.error("[admin/archive/export-xlsx] GET", { error: e })
    return errorResponse(e instanceof Error ? e.message : "Erreur export", 500)
  }
}
