/**
 * Calcul des moyennes par semestre et moyenne générale.
 * Semestre 1 + Semestre 2 → Moyenne globale = (M1 + M2) / 2
 */

import type { PrismaClient } from "@prisma/client"
import { getNextClasses, hasOrientationChoice } from "./school-levels"

export interface SemesterAverages {
  averageS1: number | null
  averageS2: number | null
  averageGlobal: number | null
}

/** Calcule moyenne S1, S2 et globale (S1+S2)/2 pour un étudiant (notes validées, coefficients par module). */
export async function computeStudentAverage(
  prisma: PrismaClient,
  studentId: number,
  annee: string
): Promise<number | null> {
  const result = await computeStudentAverageBySemester(prisma, studentId, annee)
  return result.averageGlobal
}

/** Détail par semestre : moyenne S1, S2 et globale. */
export async function computeStudentAverageBySemester(
  prisma: PrismaClient,
  studentId: number,
  annee: string
): Promise<SemesterAverages> {
  const grades = await prisma.studentGrade.findMany({
    where: { studentId, validatedAt: { not: null } },
    select: { moduleName: true, semester: true, value: true },
  })
  if (grades.length === 0) {
    return { averageS1: null, averageS2: null, averageGlobal: null }
  }

  const coeffRows = await prisma.moduleParAnnee.findMany({
    where: { annee },
    select: { moduleName: true, coefficient: true },
  })
  const coeffByModule = new Map(coeffRows.map((r) => [r.moduleName, r.coefficient]))

  // Moyenne par module et par semestre (plusieurs notes : DS1, DS2, Examen)
  const byModuleSemester = new Map<string, { sum: number; count: number }>()
  for (const g of grades) {
    const key = `${g.moduleName}:${g.semester}`
    const cur = byModuleSemester.get(key) ?? { sum: 0, count: 0 }
    cur.sum += g.value
    cur.count += 1
    byModuleSemester.set(key, cur)
  }

  const weightedS1 = { sum: 0, coef: 0 }
  const weightedS2 = { sum: 0, coef: 0 }
  const modulesSeen = new Set<string>()
  for (const [key, { sum, count }] of byModuleSemester) {
    const [moduleName, sem] = key.split(":")
    const semester = parseInt(sem, 10)
    const avg = sum / count
    const coef = coeffByModule.get(moduleName) ?? 1
    if (semester === 1) {
      weightedS1.sum += avg * coef
      weightedS1.coef += coef
    } else {
      weightedS2.sum += avg * coef
      weightedS2.coef += coef
    }
    modulesSeen.add(moduleName)
  }

  const round = (x: number) => Math.round(x * 100) / 100
  const averageS1 = weightedS1.coef > 0 ? round(weightedS1.sum / weightedS1.coef) : null
  const averageS2 = weightedS2.coef > 0 ? round(weightedS2.sum / weightedS2.coef) : null
  // Moyenne globale uniquement si les deux semestres sont présents (décision fin d'année = après S1 et S2).
  let averageGlobal: number | null = null
  if (averageS1 != null && averageS2 != null) {
    averageGlobal = round((averageS1 + averageS2) / 2)
  }

  return { averageS1, averageS2, averageGlobal }
}

export { getNextClasses, hasOrientationChoice }
