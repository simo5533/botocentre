/**
 * Téléchargement du bulletin d'un enfant (PDF) pour le parent connecté
 * GET: ?studentId= → bulletin de cet enfant (doit appartenir au parent)
 */

import { type NextRequest } from "next/server"
import { requireParent } from "@/lib/parent-auth"
import { prisma } from "@/database/db"
import { errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { generateBulletinPDF } from "@/lib/pdf-generator"

export async function GET(req: NextRequest) {
  try {
    const payload = await requireParent(req)
    const studentIdParam = req.nextUrl.searchParams.get("studentId")
    if (!studentIdParam) return errorResponse("studentId requis", 400)
    const studentId = parseInt(studentIdParam, 10)
    if (isNaN(studentId)) return errorResponse("studentId invalide", 400)

    const parent = await prisma.parent.findUnique({
      where: { id: payload.parentId },
      select: {
        students: {
          where: { id: studentId },
          select: { id: true, firstName: true, lastName: true, filiere: true, annee: true },
        },
      },
    })
    if (!parent || parent.students.length === 0) return errorResponse("Enfant introuvable ou non rattaché", 404)

    const student = parent.students[0]
    const grades = await prisma.studentGrade.findMany({
      where: { studentId: student.id, validatedAt: { not: null } },
      select: { moduleName: true, value: true },
      orderBy: [{ moduleName: "asc" }, { gradeIndex: "asc" }],
    })

    const byModule: Record<string, number[]> = {}
    for (const g of grades) {
      if (!byModule[g.moduleName]) byModule[g.moduleName] = []
      byModule[g.moduleName].push(g.value)
    }
    const modules = Object.entries(byModule).map(([moduleName, values]) => {
      const average = values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0
      return {
        moduleName,
        grades: values,
        average: Math.round(average * 100) / 100,
      }
    })
    const overallAverage =
      modules.length > 0
        ? Math.round((modules.reduce((s, m) => s + m.average, 0) / modules.length) * 100) / 100
        : null

    const pdfBytes = await generateBulletinPDF({
      firstName: student.firstName,
      lastName: student.lastName,
      filiere: student.filiere ?? undefined,
      annee: student.annee ?? undefined,
      modules,
      overallAverage,
    })

    const filename = `bulletin-${student.firstName}-${student.lastName}-${Date.now()}.pdf`.replace(/\s+/g, "-")
    const ab = pdfBytes.buffer.slice(
      pdfBytes.byteOffset,
      pdfBytes.byteOffset + pdfBytes.byteLength
    )
    return new Response(ab, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    })
  } catch (e) {
    logger.error("[parent/bulletin/pdf] GET Error", { error: e })
    return errorResponse("Erreur lors de la génération du bulletin", 500)
  }
}
