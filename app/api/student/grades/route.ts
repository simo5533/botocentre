/**
 * Notes de l'étudiant connecté (uniquement les notes validées par l'admin)
 * GET: retourne les notes groupées par module (visible après validation admin)
 */

import { type NextRequest } from "next/server"
import { requireAuth } from "@/lib/auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

export async function GET(_req: NextRequest) {
  try {
    const payload = await requireAuth()
    const studentId = payload.studentId
    if (!studentId) return errorResponse("Étudiant non authentifié", 401)

    const grades = await prisma.studentGrade.findMany({
      where: {
        studentId,
        validatedAt: { not: null },
      },
      select: { moduleName: true, semester: true, gradeIndex: true, value: true },
      orderBy: [{ moduleName: "asc" }, { semester: "asc" }, { gradeIndex: "asc" }],
    })

    const byModuleSemester: Record<string, { semester1: { gradeIndex: number; value: number }[]; semester2: { gradeIndex: number; value: number }[] }> = {}
    for (const g of grades) {
      if (!byModuleSemester[g.moduleName]) {
        byModuleSemester[g.moduleName] = { semester1: [], semester2: [] }
      }
      const arr = g.semester === 2 ? byModuleSemester[g.moduleName].semester2 : byModuleSemester[g.moduleName].semester1
      arr.push({ gradeIndex: g.gradeIndex, value: g.value })
    }
    for (const m of Object.values(byModuleSemester)) {
      m.semester1.sort((a, b) => a.gradeIndex - b.gradeIndex)
      m.semester2.sort((a, b) => a.gradeIndex - b.gradeIndex)
    }

    const student = await prisma.student.findUnique({
      where: { id: studentId },
      select: { annee: true },
    })
    const { computeStudentAverageBySemester } = await import("@/lib/student-average")
    const semesters = student?.annee
      ? await computeStudentAverageBySemester(prisma, studentId, student.annee)
      : { averageS1: null, averageS2: null, averageGlobal: null }

    const modules = Object.entries(byModuleSemester).map(([moduleName, data]) => {
      const allGrades = [...data.semester1, ...data.semester2]
      const avg = allGrades.length ? allGrades.reduce((s, g) => s + g.value, 0) / allGrades.length : 0
      return {
        moduleName,
        semester1: data.semester1,
        semester2: data.semester2,
        average: Math.round(avg * 100) / 100,
      }
    })

    return successResponse({
      modules,
      averageS1: semesters.averageS1,
      averageS2: semesters.averageS2,
      overallAverage: semesters.averageGlobal,
    })
  } catch (e) {
    logger.error("[student/grades] GET Error", { error: e })
    return errorResponse("Erreur lors de la récupération des notes", 500)
  }
}
