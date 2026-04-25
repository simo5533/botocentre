/**
 * Logique partagée : calcul des décisions de fin d'année et affectation aux classes.
 * (moyenne annuelle S1+S2 : < 10 redoublement, ≥ 10 passage)
 */

import type { PrismaClient } from "@prisma/client"
import { getCurrentSchoolYear } from "@/lib/school-year"
import { computeStudentAverage, getNextClasses } from "@/lib/student-average"
import { getAssignedOptionByGrades } from "@/lib/orientation-rules"
import {
  ANNEES_VALIDES,
  isNiveauAvecChoixFiliereObligatoire,
  getNiveauForAnnee,
} from "@/lib/school-levels"

const SEUIL_PASSAGE = 10

export type ComputeFinAnneeResult = {
  schoolYear: string
  processed: number
  created: number
  updated: number
  skipped: number
}

/** Calcule et enregistre les décisions + met à jour Student.annee / filiere. */
export async function computeFinAnneeDecisions(prisma: PrismaClient): Promise<ComputeFinAnneeResult> {
  const schoolYear = await getCurrentSchoolYear(prisma)

  const students = await prisma.student.findMany({
    where: { annee: { in: [...ANNEES_VALIDES] } },
    select: { id: true, firstName: true, lastName: true, annee: true },
  })

  let created = 0
  let updated = 0
  let skipped = 0
  for (const s of students) {
    const average = await computeStudentAverage(prisma, s.id, s.annee)
    if (average == null) {
      skipped++
      continue
    }
    const decision = average < SEUIL_PASSAGE ? "REDOUBLEMENT" : "PASSAGE"
    const nextClasses = getNextClasses(s.annee)
    let targetAnnee: string | null
    let pendingChoice = false
    if (decision === "REDOUBLEMENT") {
      targetAnnee = s.annee
    } else if (decision === "PASSAGE" && nextClasses.length === 1) {
      targetAnnee = nextClasses[0]
    } else if (decision === "PASSAGE" && nextClasses.length > 1) {
      targetAnnee = await getAssignedOptionByGrades(prisma, s.id, s.annee, nextClasses)
      pendingChoice = false
    } else {
      targetAnnee = null
    }
    if (decision === "PASSAGE" && nextClasses.length > 0 && isNiveauAvecChoixFiliereObligatoire(s.annee) && !targetAnnee) {
      targetAnnee = nextClasses[0]
    }

    const existing = await prisma.studentYearDecision.findUnique({
      where: { studentId_schoolYear: { studentId: s.id, schoolYear } },
    })

    const data = {
      decision,
      average,
      targetAnnee,
      pendingOrientationChoice: pendingChoice,
    }

    if (existing) {
      await prisma.studentYearDecision.update({
        where: { id: existing.id },
        data,
      })
      updated++
    } else {
      await prisma.studentYearDecision.create({
        data: {
          studentId: s.id,
          schoolYear,
          ...data,
        },
      })
      created++
    }

    if (targetAnnee) {
      const niveau = getNiveauForAnnee(targetAnnee)
      await prisma.student.update({
        where: { id: s.id },
        data: {
          annee: targetAnnee,
          ...(niveau && { filiere: niveau }),
        },
      })
    }
  }

  return {
    schoolYear,
    processed: students.length,
    created,
    updated,
    skipped,
  }
}

export type ApplyFinAnneeResult = { updatedStudents: number; schoolYear: string }

/** Réassigne classId selon les décisions (classe la moins chargée par année cible). */
export async function applyFinAnneeClassAssignments(
  prisma: PrismaClient,
  schoolYear: string
): Promise<ApplyFinAnneeResult> {
  const decisions = await prisma.studentYearDecision.findMany({
    where: { schoolYear, targetAnnee: { not: null } },
    select: { studentId: true, decision: true, targetAnnee: true },
  })

  if (decisions.length === 0) {
    return { updatedStudents: 0, schoolYear }
  }

  const classCache = new Map<string, { id: number; count: number }[]>()

  const chooseClassForAnnee = async (annee: string): Promise<number | null> => {
    if (!classCache.has(annee)) {
      const classes = await prisma.classe.findMany({
        where: { annee },
        include: { _count: { select: { students: true } } },
        orderBy: { id: "asc" },
      })
      classCache.set(
        annee,
        classes.map((c) => ({ id: c.id, count: c._count.students ?? 0 }))
      )
    }
    const rows = classCache.get(annee) ?? []
    if (rows.length === 0) return null
    rows.sort((a, b) => a.count - b.count)
    rows[0].count += 1
    return rows[0].id
  }

  let updated = 0
  await prisma.$transaction(async (tx) => {
    for (const d of decisions) {
      const targetAnnee = d.targetAnnee ?? null
      if (!targetAnnee) continue

      const niveau = getNiveauForAnnee(targetAnnee)
      const classId = await chooseClassForAnnee(targetAnnee)

      await tx.student.update({
        where: { id: d.studentId },
        data: {
          annee: targetAnnee,
          ...(niveau && { filiere: niveau }),
          ...(classId != null ? { classId } : {}),
        },
      })
      updated++
    }
  })

  return { updatedStudents: updated, schoolYear }
}
