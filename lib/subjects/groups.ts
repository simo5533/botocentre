import { prisma } from "@/database/db"
import { getCurrentSchoolYear } from "@/lib/school-year"

export type ClassRosterStudent = {
  id: number
  firstName: string
  lastName: string
  email: string
  classId: number
}

/** Places prises : élèves dont la classe principale est ce groupe, plus les inscriptions matière actives. */
export async function occupiedSeats(classId: number, excludeStudentId?: number): Promise<number> {
  const byClass = await occupiedSeatsByClass([classId], excludeStudentId)
  return byClass.get(classId) ?? 0
}

export async function occupiedSeatsByClass(
  classIds: number[],
  excludeStudentId?: number,
): Promise<Map<number, number>> {
  const result = new Map<number, Set<number>>()
  for (const id of classIds) result.set(id, new Set())
  if (classIds.length === 0) return new Map()

  const schoolYear = await getCurrentSchoolYear(prisma)
  const [students, enrollments] = await Promise.all([
    prisma.student.findMany({
      where: {
        classId: { in: classIds },
        subjectEnrollments: { none: {} },
        ...(excludeStudentId != null ? { id: { not: excludeStudentId } } : {}),
      },
      select: { id: true, classId: true },
    }),
    prisma.studentSubjectEnrollment.findMany({
      where: {
        classId: { in: classIds },
        status: "ACTIVE",
        schoolYear,
        ...(excludeStudentId != null ? { studentId: { not: excludeStudentId } } : {}),
      },
      select: { studentId: true, classId: true },
    }),
  ])

  for (const student of students) {
    if (student.classId == null) continue
    result.get(student.classId)?.add(student.id)
  }
  for (const enrollment of enrollments) {
    if (enrollment.classId == null) continue
    result.get(enrollment.classId)?.add(enrollment.studentId)
  }

  const counts = new Map<number, number>()
  for (const [classId, ids] of result) counts.set(classId, ids.size)
  return counts
}

/** Identifiants d'élèves présents dans le groupe, classe principale ou inscription matière active. */
export async function rosterStudentIds(classId: number): Promise<number[]> {
  const roster = await rosterForClasses([classId])
  return [...new Set(roster.map((student) => student.id))]
}

export async function rosterForClasses(classIds: number[]): Promise<ClassRosterStudent[]> {
  if (classIds.length === 0) return []
  const schoolYear = await getCurrentSchoolYear(prisma)
  const [byClass, enrolled] = await Promise.all([
    prisma.student.findMany({
      where: { classId: { in: classIds }, subjectEnrollments: { none: {} } },
      select: { id: true, firstName: true, lastName: true, email: true, classId: true },
    }),
    prisma.studentSubjectEnrollment.findMany({
      where: { classId: { in: classIds }, status: "ACTIVE", schoolYear },
      select: {
        classId: true,
        student: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    }),
  ])

  const seen = new Set<string>()
  const rows: ClassRosterStudent[] = []
  const push = (student: { id: number; firstName: string; lastName: string; email: string }, classId: number) => {
    const key = `${student.id}:${classId}`
    if (seen.has(key)) return
    seen.add(key)
    rows.push({ ...student, classId })
  }

  for (const student of byClass) {
    if (student.classId == null) continue
    push(student, student.classId)
  }
  for (const enrollment of enrolled) {
    if (enrollment.classId == null) continue
    push(enrollment.student, enrollment.classId)
  }

  rows.sort((a, b) => a.lastName.localeCompare(b.lastName, "fr") || a.firstName.localeCompare(b.firstName, "fr"))
  return rows
}

/**
 * Groupes dont l'emploi du temps compte pour l'élève.
 * Sans inscription matière active, on conserve la classe principale historique.
 */
export async function scheduleClassIdsForStudent(
  studentId: number,
  legacyClassId: number | null,
): Promise<number[]> {
  const map = await scheduleClassIdsForStudents([{ id: studentId, classId: legacyClassId }])
  return map.get(studentId) ?? []
}

export type PersonalScheduleSlot = {
  id: number
  classId: number
  className: string
  dayOfWeek: number
  startTime: string
  endTime: string
  subject: string
  room: string | null
  professor: { firstName: string | null; lastName: string | null } | null
}

function foldSubjectName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
}

export function matchesEnrollmentSlot(
  enrollment: { subjectId: number; subject: { name: string } },
  groupSubjectId: number | null,
  slotSubject: string,
): boolean {
  if (groupSubjectId !== null && groupSubjectId !== enrollment.subjectId) return false
  const name = foldSubjectName(enrollment.subject.name)
  return name.length > 0 && name === foldSubjectName(slotSubject)
}

/**
 * Créneaux de l'élève : uniquement les matières actives.
 * Seul le groupe explicitement affecté produit des créneaux.
 * Une inscription sans groupe reste en attente.
 * Sans inscription matière, on conserve l'emploi du groupe principal.
 */
export async function scheduleSlotsForStudent(studentId: number): Promise<{
  subjects: string[]
  slots: PersonalScheduleSlot[]
}> {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    select: { id: true, classId: true, annee: true },
  })
  if (!student) return { subjects: [], slots: [] }

  const schoolYear = await getCurrentSchoolYear(prisma)
  const enrollments = await prisma.studentSubjectEnrollment.findMany({
    where: { studentId, schoolYear, status: "ACTIVE" },
    select: {
      classId: true,
      subjectId: true,
      subject: { select: { name: true } },
    },
  })

  const mapSlot = (slot: {
    id: number
    classId: number
    dayOfWeek: number
    startTime: string
    endTime: string
    subject: string
    room: string | null
    professor: PersonalScheduleSlot["professor"]
    classe: { name: string }
  }): PersonalScheduleSlot => ({
    id: slot.id,
    classId: slot.classId,
    className: slot.classe.name,
    dayOfWeek: slot.dayOfWeek,
    startTime: slot.startTime,
    endTime: slot.endTime,
    subject: slot.subject,
    room: slot.room,
    professor: slot.professor ?? null,
  })

  if (enrollments.length === 0) {
    const hasHistory = await prisma.studentSubjectEnrollment.count({ where: { studentId } })
    if (hasHistory > 0 || student.classId == null) return { subjects: [], slots: [] }
    const slots = await prisma.classScheduleSlot.findMany({
      where: { classId: student.classId },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
      select: {
        id: true,
        classId: true,
        dayOfWeek: true,
        startTime: true,
        endTime: true,
        subject: true,
        room: true,
        classe: { select: { name: true } },
        professor: { select: { firstName: true, lastName: true } },
      },
    })
    return { subjects: [], slots: slots.map(mapSlot) }
  }

  const assignedClassIds = [...new Set(enrollments.flatMap(e => e.classId == null ? [] : [e.classId]))]
  const classes = await prisma.classe.findMany({
    where: { id: { in: assignedClassIds } },
    select: { id: true, name: true, annee: true, subjectId: true },
  })
  const classById = new Map(classes.map((classe) => [classe.id, classe]))
  const classIds = classes.map((classe) => classe.id)
  const rows =
    classIds.length === 0
      ? []
      : await prisma.classScheduleSlot.findMany({
          where: { classId: { in: classIds } },
          include: { professor: { select: { firstName: true, lastName: true } } },
          orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
        })

  const chosen = new Map<number, PersonalScheduleSlot>()

  for (const enrollment of enrollments) {
    if (enrollment.classId == null) continue
    const classe = classById.get(enrollment.classId)
    if (!classe) continue
    for (const slot of rows) {
      if (slot.classId !== enrollment.classId) continue
      if (!matchesEnrollmentSlot(enrollment, classe.subjectId, slot.subject)) continue
      chosen.set(slot.id, mapSlot({ ...slot, classe }))
    }
  }

  const slots = [...chosen.values()].sort(
    (a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime),
  )
  return {
    subjects: enrollments.map((enrollment) => enrollment.subject.name),
    slots,
  }
}

export async function scheduleClassIdsForStudents(
  students: { id: number; classId: number | null }[],
): Promise<Map<number, number[]>> {
  const result = new Map<number, number[]>()
  if (students.length === 0) return result
  const schoolYear = await getCurrentSchoolYear(prisma)
  const enrollments = await prisma.studentSubjectEnrollment.findMany({
    where: {
      studentId: { in: students.map((student) => student.id) },
      schoolYear,

    },
    select: { studentId: true, classId: true, status: true },
  })
  const managed = new Set(enrollments.map(e => e.studentId))
  const historical = await prisma.studentSubjectEnrollment.findMany({ where: { studentId: { in: students.map(s => s.id) } }, select: { studentId: true }, distinct: ["studentId"] })
  for (const row of historical) managed.add(row.studentId)
  const byStudent = new Map<number, number[]>()
  for (const enrollment of enrollments) {
    if (enrollment.status !== "ACTIVE" || enrollment.classId == null) continue
    const list = byStudent.get(enrollment.studentId) ?? []
    if (!list.includes(enrollment.classId)) list.push(enrollment.classId)
    byStudent.set(enrollment.studentId, list)
  }
  for (const student of students) {
    const enrolled = byStudent.get(student.id) ?? []
    if (enrolled.length > 0) result.set(student.id, enrolled)
    else result.set(student.id, !managed.has(student.id) && student.classId != null ? [student.classId] : [])
  }
  return result
}
