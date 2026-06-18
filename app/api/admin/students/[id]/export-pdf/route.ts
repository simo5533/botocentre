/**
 * Export PDF fiche élève (toutes les infos de la carte admin)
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
        fatherName: true,
        motherName: true,
        registrationNumber: true,
        cin: true,
        dateOfBirth: true,
        placeOfBirth: true,
        phone: true,
        address: true,
        postalCode: true,
        city: true,
        tutorFullName: true,
        tutorPhone: true,
        tutorRelation: true,
        filiere: true,
        annee: true,
        financialStatus: true,
        isLoginBlocked: true,
        loginBlockedMessage: true,
        twoFactorEnabled: true,
        photoUrl: true,
        createdAt: true,
        classe: { select: { name: true } },
        parent: {
          select: { email: true, firstName: true, lastName: true },
        },
        _count: { select: { classAbsences: true } },
      },
    })

    if (!student) {
      return errorResponse("Étudiant non trouvé", 404)
    }

    const absenceUnjustified = await prisma.classAbsence.count({
      where: { studentId: id, justified: false },
    })

    const parentName = student.parent
      ? [student.parent.firstName, student.parent.lastName].filter(Boolean).join(" ")
      : null

    const pdfBytes = await buildStudentCardPdfBytes({
      firstName: student.firstName,
      lastName: student.lastName,
      email: student.email,
      fatherName: student.fatherName,
      motherName: student.motherName,
      registrationNumber: student.registrationNumber,
      cin: student.cin,
      dateOfBirth: student.dateOfBirth,
      placeOfBirth: student.placeOfBirth,
      phone: student.phone,
      address: student.address,
      postalCode: student.postalCode,
      city: student.city,
      tutorFullName: student.tutorFullName,
      tutorPhone: student.tutorPhone,
      tutorRelation: student.tutorRelation,
      filiere: student.filiere,
      annee: student.annee,
      classeName: student.classe?.name ?? null,
      financialStatus: student.financialStatus,
      isLoginBlocked: student.isLoginBlocked,
      absenceCount: student._count.classAbsences,
      absenceUnjustifiedCount: absenceUnjustified,
      twoFactorEnabled: student.twoFactorEnabled,
      createdAt: student.createdAt.toISOString(),
      loginBlockedMessage: student.loginBlockedMessage,
      photoUrl: student.photoUrl,
      parentEmail: student.parent?.email ?? null,
      parentName: parentName || null,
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
