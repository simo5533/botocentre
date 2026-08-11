import { prisma } from "@/database/db"

function randNote(): number {
  return Math.round((8 + Math.random() * 10) * 2) / 2
}

export async function fillRandomGrades(opts?: { professorId?: number }): Promise<{
  saved: number
  students: number
  classes: number
  modules: number
}> {
  const slots = await prisma.classScheduleSlot.findMany({
    where: opts?.professorId ? { professorId: opts.professorId } : { professorId: { not: null } },
    select: { professorId: true, classId: true, subject: true },
  })
  const groups = new Map<string, { professorId: number; classId: number; moduleName: string }>()
  for (const s of slots) {
    if (s.professorId == null || !s.subject.trim()) continue
    const key = `${s.professorId}:${s.classId}:${s.subject}`
    groups.set(key, { professorId: s.professorId, classId: s.classId, moduleName: s.subject.trim() })
  }
  if (groups.size === 0) {
    throw new Error(
      opts?.professorId
        ? "Aucun créneau/matière affecté. Impossible de saisir des notes."
        : "Aucun professeur avec un créneau. Créez un emploi du temps d’abord.",
    )
  }

  const studentIds = new Set<number>()
  const classIds = new Set<number>()
  let saved = 0
  const now = new Date()
  const numGrades = 3

  for (const g of groups.values()) {
    classIds.add(g.classId)
    await prisma.moduleGradeConfig.upsert({
      where: {
        professorId_classId_moduleName: {
          professorId: g.professorId,
          classId: g.classId,
          moduleName: g.moduleName,
        },
      },
      create: {
        professorId: g.professorId,
        classId: g.classId,
        moduleName: g.moduleName,
        numGrades,
      },
      update: { numGrades },
    })
    const students = await prisma.student.findMany({
      where: { classId: g.classId },
      select: { id: true },
    })
    for (const st of students) {
      studentIds.add(st.id)
      for (const semester of [1, 2] as const) {
        for (let gradeIndex = 1; gradeIndex <= numGrades; gradeIndex++) {
          await prisma.studentGrade.upsert({
            where: {
              studentId_professorId_moduleName_semester_gradeIndex: {
                studentId: st.id,
                professorId: g.professorId,
                moduleName: g.moduleName,
                semester,
                gradeIndex,
              },
            },
            create: {
              studentId: st.id,
              professorId: g.professorId,
              moduleName: g.moduleName,
              semester,
              gradeIndex,
              value: randNote(),
              validatedAt: now,
            },
            update: { value: randNote(), validatedAt: now },
          })
          saved++
        }
      }
    }
  }

  return { saved, students: studentIds.size, classes: classIds.size, modules: groups.size }
}
