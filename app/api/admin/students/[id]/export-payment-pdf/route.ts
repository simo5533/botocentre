/**
 * Export PDF récapitulatif des paiements (tous les mois)
 * GET — admin authentifié
 */

import { type NextRequest, NextResponse } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import {
  buildStudentPaymentPdfBytes,
  safeStudentPaymentPdfFilename,
} from "@/lib/student-payment-pdf"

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
        registrationNumber: true,
        filiere: true,
        annee: true,
        financialStatus: true,
        classe: { select: { name: true, referenceMonthlyFee: true } },
      },
    })

    if (!student) {
      return errorResponse("Étudiant non trouvé", 404)
    }

    const entries = await prisma.studentMonthlyPaymentEntry.findMany({
      where: { studentId: id },
      orderBy: [{ yearMonth: "desc" }, { createdAt: "desc" }],
      include: {
        admin: { select: { email: true, firstName: true, lastName: true } },
      },
    })

    const refFee = student.classe?.referenceMonthlyFee

    const pdfBytes = await buildStudentPaymentPdfBytes({
      firstName: student.firstName,
      lastName: student.lastName,
      email: student.email,
      registrationNumber: student.registrationNumber,
      filiere: student.filiere,
      annee: student.annee,
      classeName: student.classe?.name ?? null,
      referenceMonthlyFee: refFee != null ? refFee.toString() : null,
      financialStatus: student.financialStatus,
      entries: entries.map((e) => ({
        yearMonth: e.yearMonth,
        amount: e.amount.toString(),
        remise: e.remise != null ? e.remise.toString() : null,
        motif: e.motif,
        description: e.description ?? e.note,
        paymentMethod: e.paymentMethod,
        createdAt: e.createdAt.toISOString(),
        recordedBy: e.admin
          ? [e.admin.firstName, e.admin.lastName].filter(Boolean).join(" ") || e.admin.email
          : null,
      })),
    })

    const filename = safeStudentPaymentPdfFilename(student.firstName, student.lastName)

    return new NextResponse(pdfBytes as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "Cache-Control": "no-store",
      },
    })
  } catch (e) {
    logger.error("[admin/students/export-payment-pdf] GET", { error: e })
    return errorResponse("Erreur lors de la génération du PDF paiements", 500)
  }
}
