/**
 * Notes des enfants du parent (uniquement les notes validées par l'admin)
 * GET: retourne pour chaque enfant les notes par module (validatedAt non null)
 */

import { type NextRequest } from "next/server"
import { requireParent } from "@/lib/parent-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

export async function GET(req: NextRequest) {
  try {
    const payload = await requireParent(req)
    const parent = await prisma.parent.findUnique({
      where: { id: payload.parentId },
      select: {
        students: {
          select: { id: true, firstName: true, lastName: true },
        },
      },
    })
    if (!parent) return errorResponse("Parent introuvable", 404)

    const studentIds = parent.students.map((s) => s.id)
    if (studentIds.length === 0) {
      return successResponse({ children: [] })
    }

    const gradeRows = await prisma.studentGrade.findMany({
      where: {
        studentId: { in: studentIds },
        validatedAt: { not: null },
      },
      select: { studentId: true, moduleName: true, gradeIndex: true, value: true },
      orderBy: [{ moduleName: "asc" }, { gradeIndex: "asc" }],
    })

    const byStudent: Record<
      number,
      Record<string, { gradeIndex: number; value: number }[]>
    > = {}
    for (const s of parent.students) byStudent[s.id] = {}
    for (const g of gradeRows) {
      if (!byStudent[g.studentId][g.moduleName]) byStudent[g.studentId][g.moduleName] = []
      byStudent[g.studentId][g.moduleName].push({ gradeIndex: g.gradeIndex, value: g.value })
    }
    for (const mod of Object.values(byStudent)) {
      for (const arr of Object.values(mod)) arr.sort((a, b) => a.gradeIndex - b.gradeIndex)
    }

    const children = parent.students.map((s) => {
      const modules = Object.entries(byStudent[s.id] ?? {}).map(([moduleName, grades]) => {
        const avg = grades.length ? grades.reduce((a, g) => a + g.value, 0) / grades.length : 0
        return {
          moduleName,
          grades,
          average: Math.round(avg * 100) / 100,
        }
      })
      const overallAverage =
        modules.length > 0
          ? Math.round((modules.reduce((a, m) => a + m.average, 0) / modules.length) * 100) / 100
          : null
      return {
        studentId: s.id,
        firstName: s.firstName,
        lastName: s.lastName,
        modules,
        overallAverage,
      }
    })

    return successResponse({ children })
  } catch (e) {
    logger.error("[parent/grades] GET Error", { error: e })
    return errorResponse("Erreur lors de la récupération des notes", 500)
  }
}
