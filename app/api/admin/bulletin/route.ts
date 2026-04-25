/**
 * Admin – Bulletin : notes par classe
 * GET: ?classId= → liste des étudiants avec notes par module (toutes les notes, validatedAt)
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()
    const classIdParam = req.nextUrl.searchParams.get("classId")
    const semesterParam = req.nextUrl.searchParams.get("semester") // "1" | "2" | "all" (fin d'année = note globale)
    if (!classIdParam) {
      return successResponse({ class: null, students: [], moduleNames: [] })
    }
    const classId = parseInt(classIdParam, 10)
    if (isNaN(classId)) return errorResponse("classId invalide", 400)
    const isFinAnnee = semesterParam === "all" || semesterParam === "fin_annee"
    const semesterFilter = semesterParam === "2" ? 2 : semesterParam === "1" ? 1 : null

    const classe = await prisma.classe.findUnique({
      where: { id: classId },
      select: { id: true, name: true, annee: true },
    })
    if (!classe) return errorResponse("Classe introuvable", 404)

    const students = await prisma.student.findMany({
      where: { classId },
      select: { id: true, firstName: true, lastName: true },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    })

    const gradeRows = await prisma.studentGrade.findMany({
      where: {
        studentId: { in: students.map((s) => s.id) },
        ...(semesterFilter != null ? { semester: semesterFilter } : {}),
      },
      select: { studentId: true, moduleName: true, semester: true, gradeIndex: true, value: true, validatedAt: true },
    })

    const moduleNames = [...new Set(gradeRows.map((g) => g.moduleName))].sort()
    type ModuleGrade = { grades: { gradeIndex: number; value: number }[]; validatedAt: string | null }
    const gradesByStudent: Record<
      number,
      Record<string, { semester1?: ModuleGrade; semester2?: ModuleGrade }>
    > = {}
    for (const s of students) gradesByStudent[s.id] = {}
    for (const g of gradeRows) {
      const semKey = g.semester === 2 ? "semester2" : "semester1"
      if (!gradesByStudent[g.studentId][g.moduleName]) {
        gradesByStudent[g.studentId][g.moduleName] = {}
      }
      if (!gradesByStudent[g.studentId][g.moduleName][semKey]) {
        gradesByStudent[g.studentId][g.moduleName][semKey] = { grades: [], validatedAt: null }
      }
      gradesByStudent[g.studentId][g.moduleName][semKey].grades.push({ gradeIndex: g.gradeIndex, value: g.value })
    }
    const perModuleSemesterValidated: Record<string, { all: boolean; date: string | null }> = {}
    for (const g of gradeRows) {
      const key = `${g.studentId}:${g.moduleName}:${g.semester}`
      if (!perModuleSemesterValidated[key]) {
        perModuleSemesterValidated[key] = { all: !!g.validatedAt, date: g.validatedAt ? g.validatedAt.toISOString() : null }
      } else if (g.validatedAt == null) {
        perModuleSemesterValidated[key].all = false
      }
    }
    for (const sid of Object.keys(gradesByStudent)) {
      for (const mod of Object.keys(gradesByStudent[Number(sid)])) {
        const s1 = gradesByStudent[Number(sid)][mod].semester1
        const s2 = gradesByStudent[Number(sid)][mod].semester2
        if (s1) {
          const v = perModuleSemesterValidated[`${sid}:${mod}:1`]
          s1.validatedAt = v?.all && v?.date ? v.date : null
        }
        if (s2) {
          const v = perModuleSemesterValidated[`${sid}:${mod}:2`]
          s2.validatedAt = v?.all && v?.date ? v.date : null
        }
      }
    }
    for (const mod of Object.values(gradesByStudent)) {
      for (const m of Object.values(mod)) {
        if (m.semester1) m.semester1.grades.sort((a, b) => a.gradeIndex - b.gradeIndex)
        if (m.semester2) m.semester2.grades.sort((a, b) => a.gradeIndex - b.gradeIndex)
      }
    }

    const { computeStudentAverageBySemester } = await import("@/lib/student-average")
    const studentsWithGrades = await Promise.all(
      students.map(async (s) => {
        const semesters = classe.annee
          ? await computeStudentAverageBySemester(prisma, s.id, classe.annee)
          : { averageS1: null, averageS2: null, averageGlobal: null }
        const raw = gradesByStudent[s.id] ?? {}
        let gradesByModule: Record<string, { grades: { gradeIndex: number; value: number }[]; validatedAt: string | null; average?: number }>
        if (isFinAnnee) {
          gradesByModule = {}
          for (const [mod, data] of Object.entries(raw)) {
            const d = data as { semester1?: { grades: { value: number }[]; validatedAt: string | null }; semester2?: { grades: { value: number }[]; validatedAt: string | null } }
            const s1 = d.semester1?.grades ?? []
            const s2 = d.semester2?.grades ?? []
            const vals = [...s1.map((g) => g.value), ...s2.map((g) => g.value)]
            const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0
            const validatedAt = d.semester2?.validatedAt ?? d.semester1?.validatedAt ?? null
            gradesByModule[mod] = {
              grades: vals.map((v, i) => ({ gradeIndex: i + 1, value: v })),
              validatedAt,
              average: Math.round(avg * 100) / 100,
            }
          }
        } else {
          const flat: Record<string, { grades: { gradeIndex: number; value: number }[]; validatedAt: string | null }> = {}
          const key = semesterFilter === 2 ? "semester2" : "semester1"
          for (const [mod, data] of Object.entries(raw)) {
            const block = (data as Record<string, { grades: { gradeIndex: number; value: number }[]; validatedAt: string | null } | undefined>)[key]
            if (block) flat[mod] = block
          }
          gradesByModule = flat
        }
        return {
          id: s.id,
          firstName: s.firstName,
          lastName: s.lastName,
          gradesByModule,
          averageS1: semesters.averageS1,
          averageS2: semesters.averageS2,
          averageGlobal: semesters.averageGlobal,
          isFinAnnee,
        }
      })
    )

    return successResponse({
      class: { id: classe.id, name: classe.name, annee: classe.annee },
      students: studentsWithGrades,
      moduleNames,
    })
  } catch (e) {
    logger.error("[admin/bulletin] GET Error", { error: e })
    return errorResponse("Erreur lors de la récupération du bulletin", 500)
  }
}
