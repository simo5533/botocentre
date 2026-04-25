/**
 * Export PDF d'une archive d'effectif : page de garde + une fiche lisible par élève (texte, pas de JSON brut).
 * GET — admin, téléchargement fichier.
 */

import { type NextRequest, NextResponse } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { buildClassArchivePdfBytes, safeArchivePdfFilename } from "@/lib/archive-export-pdf"

export const runtime = "nodejs"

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

    const pdfBytes = await buildClassArchivePdfBytes({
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

    const filename = safeArchivePdfFilename(archive.className, archive.schoolYear)

    logger.info("[admin/archive/export-pdf] GET", { archiveId: id, filename })

    return new NextResponse(pdfBytes as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "Cache-Control": "no-store",
      },
    })
  } catch (e) {
    logger.error("[admin/archive/export-pdf] GET", { error: e })
    return errorResponse(e instanceof Error ? e.message : "Erreur export PDF", 500)
  }
}
