/**
 * Export PDF fiche élève (carte admin : photo + infos principales)
 * GET — admin authentifié
 */

import { type NextRequest, NextResponse } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { buildStudentCardPdfBytes, safeStudentCardPdfFilename } from "@/lib/student-card-pdf"

export const runtime = "nodejs"

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id: idParam } = await params
    const id = parseInt(idParam, 10)
    if (Number.isNaN(id) || id < 1) {
      return errorResponse("ID invalide", 400)
    }

    const student = await prisma.student.findUnique({
      where: { id },
      select: {
        firstName: true,
        lastName: true,
        email: true,
        filiere: true,
        annee: true,
        financialStatus: true,
        photoUrl: true,
        createdAt: true,
        classe: { select: { name: true } },
        _count: { select: { classAbsences: true } },
      },
    })

    if (!student) {
      return errorResponse("Étudiant non trouvé", 404)
    }

    const pdfBytes = await buildStudentCardPdfBytes({
      firstName: student.firstName,
      lastName: student.lastName,
      email: student.email,
      filiere: student.filiere,
      annee: student.annee,
      classeName: student.classe?.name ?? null,
      financialStatus: student.financialStatus,
      absenceCount: student._count.classAbsences,
      createdAt: student.createdAt.toISOString(),
      photoUrl: student.photoUrl,
    })

    const filename = safeStudentCardPdfFilename(student.firstName, student.lastName)

    return new NextResponse(pdfBytes as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "Cache-Control": "no-store",
      },
    })
  } catch (e) {
    logger.error("[admin/students/export-pdf] GET", { error: e })
    return errorResponse("Erreur lors de la génération du PDF", 500)
  }
}
