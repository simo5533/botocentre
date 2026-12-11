import { matchesEnrollmentSlot } from "@/lib/subjects/groups"
import { Prisma } from '@prisma/client'
import { prisma } from '@/database/db'
import { centreTransaction } from './transaction'
import { CentreRuleError } from './billing'
import { overlaps, validTimes } from './rules'
import { getCurrentSchoolYear } from '@/lib/school-year'
import { classHeadcountForRoom, findRoomByDisplayName } from '@/lib/schedule-room'

export type CentreSlot = {
  classId: number
  dayOfWeek: number
  startTime: string
  endTime: string
  subject: string
  room?: string | null
  professorId?: number | null
}

export async function validateCentreSlot(
  tx: Prisma.TransactionClient,
  input: CentreSlot,
  schoolYear: string
) {
  if (
    !Number.isInteger(input.dayOfWeek) ||
    input.dayOfWeek < 0 ||
    input.dayOfWeek > 5 ||
    !validTimes(input.startTime, input.endTime)
  )
    throw new CentreRuleError('Horaires invalides : utilisez HH:mm avec une fin après le début.')
  const group = await tx.classe.findUnique({
    where: { id: input.classId },
    include: { subject: { include: { teachers: true } } },
  })
  if (!group) throw new CentreRuleError('Groupe introuvable.')
  if (group.schoolYear && group.schoolYear !== schoolYear)
    throw new CentreRuleError('Ce groupe appartient à une autre période scolaire.')
  if (group.subject && input.subject.trim() !== group.subject.name)
    throw new CentreRuleError('La matière du créneau doit être celle du groupe.')
  if (input.professorId) {
    const professor = await tx.admin.findUnique({ where: { id: input.professorId } })
    if (!professor || professor.role !== 'PROFESSEUR' || !professor.isActive)
      throw new CentreRuleError('Professeur indisponible.')
    if (group.subject && !group.subject.teachers.some(t => t.professorId === input.professorId))
      throw new CentreRuleError("Ce professeur n'est pas affecté à cette matière.")
  } else if (group.subjectId) throw new CentreRuleError('Choisissez un professeur pour ce groupe.')

  const memberships = await tx.studentSubjectEnrollment.findMany({
    where: { schoolYear, status: 'ACTIVE', classId: input.classId },
    select: { studentId: true, subjectId: true, subject: { select: { name: true } } },
  })
  const legacy = await tx.student.findMany({
    where: { classId: input.classId, subjectEnrollments: { none: {} } },
    select: { id: true },
  })
  const ids = [...new Set([...memberships.filter(e => matchesEnrollmentSlot(e, group.subjectId, input.subject)).map(m => m.studentId), ...legacy.map(s => s.id)])]
  const otherGroups = await tx.studentSubjectEnrollment.findMany({
    where: { studentId: { in: ids }, schoolYear, status: 'ACTIVE', classId: { not: null } },
    select: { classId: true, subjectId: true, subject: { select: { name: true } }, classe: { select: { subjectId: true } } },
  })
  const slots = await tx.classScheduleSlot.findMany({
    where: { dayOfWeek: input.dayOfWeek, classe: { OR: [{ schoolYear }, { schoolYear: null }] } },
  })
  for (const slot of slots) {
    if (!overlaps(input, slot)) continue
    if (slot.classId === input.classId)
      throw new CentreRuleError('Le groupe a déjà un cours sur cet horaire.')
    if (input.professorId && slot.professorId === input.professorId)
      throw new CentreRuleError('Le professeur a déjà un cours sur cet horaire.')
    if (input.room && slot.room?.trim().toLowerCase() === input.room.trim().toLowerCase())
      throw new CentreRuleError('La salle est déjà occupée sur cet horaire.')
    if (otherGroups.some(e => e.classId === slot.classId && matchesEnrollmentSlot(e, e.classe.subjectId, slot.subject)))
      throw new CentreRuleError(
        'Un élève de ce groupe a déjà un cours dans un autre groupe sur cet horaire.'
      )
  }
  if (input.room) {
    const rooms = await tx.room.findMany({ select: { name: true, zone: true, capacity: true } })
    const room = findRoomByDisplayName(rooms, input.room)
    if (!room) throw new CentreRuleError('Choisissez une salle enregistrée dans le centre.')
    if (room.capacity < classHeadcountForRoom(ids.length, group.capacity))
      throw new CentreRuleError('La capacité de la salle est insuffisante.')
  } else if (group.subjectId) throw new CentreRuleError('Choisissez une salle pour ce groupe.')
}

export async function createCentreSlot(input: CentreSlot) {
  const year = await getCurrentSchoolYear(prisma)
  return centreTransaction(async tx => {
    await validateCentreSlot(tx, input, year)
    return tx.classScheduleSlot.create({
      data: { ...input, room: input.room?.trim() || null, professorId: input.professorId ?? null },
      include: {
        professor: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    })
  })
}

/** Generate a dedicated subject group atomically. Never deletes existing absences/history. */
export async function generateCentreSchedule(classId: number) {
  const group = await prisma.classe.findUnique({
    where: { id: classId },
    include: { subject: { include: { teachers: true } } },
  })
  if (!group?.subject)
    throw new CentreRuleError('Rattachez ce groupe à une matière avant de générer son planning.')
  const year = await getCurrentSchoolYear(prisma)
  return centreTransaction(async tx => {
    const existing = await tx.classScheduleSlot.count({ where: { classId } })
    if (existing)
      throw new CentreRuleError(
        'Le groupe possède déjà un planning. Conservez-le ou supprimez explicitement les créneaux concernés avant de générer.'
      )
    const rooms = await tx.room.findMany({ orderBy: { capacity: 'asc' } })
    const created = []
    for (let session = 0; session < group.weeklySessions; session++) {
      let placed = false
      outer: for (let day = 0; day < 6; day++) {
        // Centre support: evening weekdays, daytime Saturday.
        for (
          let minute = day === 5 ? 9 * 60 : 16 * 60;
          minute + group.sessionMinutes <= 21 * 60;
          minute += 30
        ) {
          const time = (n: number) =>
            `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`
          for (const teacher of group.subject.teachers)
            for (const room of rooms) {
              const input = {
                classId,
                dayOfWeek: day,
                startTime: time(minute),
                endTime: time(minute + group.sessionMinutes),
                subject: group.subject.name,
                professorId: teacher.professorId,
                room: room.zone ? `${room.name} · ${room.zone}` : room.name,
              }
              try {
                await validateCentreSlot(tx, input, year)
              } catch (error) {
                if (error instanceof CentreRuleError) continue
                throw error
              }
              created.push(await tx.classScheduleSlot.create({ data: input }))
              placed = true
              break outer
            }
        }
      }
      if (!placed)
        throw new CentreRuleError(
          'Impossible de placer toutes les séances sans conflit. Vérifiez les professeurs autorisés, les salles et les horaires des élèves.'
        )
    }
    return created
  })
}
