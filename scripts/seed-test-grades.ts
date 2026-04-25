/**
 * Remplit les notes de test pour tous les étudiants.
 * Utilise un professeur existant (ou le premier admin) et les modules par année (ModuleParAnnee).
 * Exécution : npm run seed:grades
 */

import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

const MODULES_FALLBACK = ["Mathématiques", "Français", "Sciences"]
const NUM_GRADES_PER_SEMESTER = 3
const MIN_GRADE = 8
const MAX_GRADE = 16

async function main() {
  console.log("📝 Remplissage des notes de test pour tous les étudiants...")

  const students = await prisma.student.findMany({
    select: { id: true, firstName: true, lastName: true, annee: true },
  })
  if (students.length === 0) {
    console.log("Aucun étudiant en base. Exécutez d'abord le seed principal (npm run prisma:seed).")
    return
  }

  let professor = await prisma.admin.findFirst({
    where: { role: "PROFESSEUR", isActive: true },
    select: { id: true },
  })
  if (!professor) {
    professor = await prisma.admin.findFirst({
      where: { isActive: true },
      select: { id: true },
    })
  }
  if (!professor) {
    console.log("Aucun admin/professeur en base. Créez-en un (npm run prisma:seed).")
    return
  }

  const professorId = professor.id
  const modulesByAnnee = await prisma.moduleParAnnee.findMany({
    select: { annee: true, moduleName: true },
  })
  const anneeToModules = new Map<string, string[]>()
  for (const m of modulesByAnnee) {
    if (!anneeToModules.has(m.annee)) anneeToModules.set(m.annee, [])
    anneeToModules.get(m.annee)!.push(m.moduleName)
  }

  const now = new Date()
  let created = 0

  for (const student of students) {
    const modules =
      anneeToModules.get(student.annee) ?? MODULES_FALLBACK
    for (const moduleName of modules) {
      for (const semester of [1, 2] as const) {
        for (let gradeIndex = 1; gradeIndex <= NUM_GRADES_PER_SEMESTER; gradeIndex++) {
          const value = MIN_GRADE + Math.random() * (MAX_GRADE - MIN_GRADE)
          const valueRounded = Math.round(value * 100) / 100
          try {
            await prisma.studentGrade.upsert({
              where: {
                studentId_professorId_moduleName_semester_gradeIndex: {
                  studentId: student.id,
                  professorId,
                  moduleName,
                  semester,
                  gradeIndex,
                },
              },
              create: {
                studentId: student.id,
                professorId,
                moduleName,
                semester,
                gradeIndex,
                value: valueRounded,
                validatedAt: now,
              },
              update: { value: valueRounded, validatedAt: now },
            })
            created++
          } catch (e) {
            console.warn(
              `Skip note ${student.id} ${moduleName} S${semester} #${gradeIndex}:`,
              (e as Error).message
            )
          }
        }
      }
    }
  }

  console.log(`✅ Notes de test : ${created} notes créées ou mises à jour (${students.length} étudiants).`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
