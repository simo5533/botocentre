/**
 * Admin – Téléchargement du bulletin de la classe en PDF
 * GET: ?classId= → PDF avec une page par étudiant (notes, moyennes, moyenne générale)
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { generateClassBulletinPDF, type BulletinPDFData } from "@/lib/pdf-generator"

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()
    const classIdParam = req.nextUrl.searchParams.get("classId")
    const semesterParam = req.nextUrl.searchParams.get("semester")
    if (!classIdParam) return errorResponse("classId requis", 400)
    const classId = parseInt(classIdParam, 10)
    if (isNaN(classId)) return errorResponse("classId invalide", 400)
    const semester = semesterParam === "2" ? 2 : 1

    const classe = await prisma.classe.findUnique({
      where: { id: classId },
      select: { id: true, name: true, annee: true },
    })
    if (!classe) return errorResponse("Classe introuvable", 404)

    const students = await prisma.student.findMany({
      where: { classId },
      select: { id: true, firstName: true, lastName: true, filiere: true, annee: true },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    })

    const gradeRows = await prisma.studentGrade.findMany({
      where: { studentId: { in: students.map((s) => s.id) }, semester },
      select: { studentId: true, moduleName: true, gradeIndex: true, value: true },
    })

    const byStudent: Record<number, Record<string, number[]>> = {}
    for (const s of students) byStudent[s.id] = {}
    for (const g of gradeRows) {
      if (!byStudent[g.studentId][g.moduleName]) byStudent[g.studentId][g.moduleName] = []
      byStudent[g.studentId][g.moduleName].push(g.value)
    }

    const studentsData: BulletinPDFData[] = students.map((s) => {
      const mods = Object.entries(byStudent[s.id] ?? {}).map(([moduleName, values]) => {
        const average = values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0
        return {
          moduleName,
          grades: values,
          average: Math.round(average * 100) / 100,
        }
      })
      const overallAverage =
        mods.length > 0
          ? Math.round((mods.reduce((a, m) => a + m.average, 0) / mods.length) * 100) / 100
          : null
      return {
        firstName: s.firstName,
        lastName: s.lastName,
        filiere: s.filiere ?? undefined,
        annee: s.annee ?? undefined,
        modules: mods,
        overallAverage,
      }
    })

    const pdfBytes = await generateClassBulletinPDF(classe.name, studentsData)
    const filename = `bulletin-semestre${semester}-${classe.name.replace(/\s+/g, "-")}-${Date.now()}.pdf`
    // Copie explicite en ArrayBuffer (évite TS Uint8Array<ArrayBufferLike> vs BlobPart/BodyInit)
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
    logger.error("[admin/bulletin/pdf] GET Error", { error: e })
    return errorResponse("Erreur lors de la génération du bulletin", 500)
  }
}
