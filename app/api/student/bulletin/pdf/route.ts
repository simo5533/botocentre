/**
 * Téléchargement du bulletin de l'étudiant connecté (PDF)
 * GET: retourne un PDF des notes validées avec moyennes
 */

import { type NextRequest } from "next/server"
import { requireAuth } from "@/lib/auth"
import { prisma } from "@/database/db"
import { errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { generateBulletinPDF } from "@/lib/pdf-generator"

export async function GET(_req: NextRequest) {
  try {
    const payload = await requireAuth()
    const studentId = payload.studentId
    if (!studentId) return errorResponse("Étudiant non authentifié", 401)

    const student = await prisma.student.findUnique({
      where: { id: studentId },
      select: { firstName: true, lastName: true, filiere: true, annee: true },
    })
    if (!student) return errorResponse("Étudiant introuvable", 404)

    const grades = await prisma.studentGrade.findMany({
      where: { studentId, validatedAt: { not: null } },
      select: { moduleName: true, gradeIndex: true, value: true },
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
    logger.error("[student/bulletin/pdf] GET Error", { error: e })
    return errorResponse("Erreur lors de la génération du bulletin", 500)
  }
}
