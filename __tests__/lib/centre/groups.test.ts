jest.mock('@/database/db', () => ({
  prisma: {
    student: { findUnique: jest.fn(), findMany: jest.fn() },
    studentSubjectEnrollment: { findMany: jest.fn(), count: jest.fn() },
    classe: { findMany: jest.fn() },
    classScheduleSlot: { findMany: jest.fn(), updateMany: jest.fn() },
    schoolSubject: { findUnique: jest.fn(), update: jest.fn() },
    $transaction: jest.fn(),
  },
}))
jest.mock('@/lib/school-year', () => ({
  getCurrentSchoolYear: jest.fn().mockResolvedValue('2026-2027'),
}))
import { prisma } from '@/database/db'
import {
  matchesEnrollmentSlot,
  scheduleSlotsForStudent,
  scheduleClassIdsForStudents,
  occupiedSeatsByClass,
} from '@/lib/subjects/groups'
import { updateSubject } from '@/lib/subjects/catalog'

const db = prisma as any
beforeEach(() => jest.clearAllMocks())
describe('explicit group memberships', () => {
  it("does not import alternative groups into an unassigned subject's timetable", async () => {
    db.student.findUnique.mockResolvedValue({ id: 1, classId: null, annee: '3ème année collège' })
    db.studentSubjectEnrollment.findMany.mockResolvedValue([
      { subjectId: 2, classId: null, subject: { name: 'Mathématiques' } },
    ])
    db.classe.findMany.mockResolvedValue([])
    const result = await scheduleSlotsForStudent(1)
    expect(result.slots).toEqual([])
    expect(result.subjects).toEqual(['Mathématiques'])
    expect(db.classe.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: { in: [] } } })
    )
    expect(db.classScheduleSlot.findMany).not.toHaveBeenCalled()
  })
  it('combines the chosen maths, physics and language groups and filters their actual lessons', async () => {
    const teacher = { firstName: 'Nadia', lastName: 'Ali' }
    const lesson = (id: number, classId: number, subject: string, dayOfWeek: number) => ({
      id, classId, subject, dayOfWeek, startTime: '16:00', endTime: '17:00', room: 'B', professor: teacher,
    })
    db.student.findUnique.mockResolvedValue({ id: 1, classId: 90 })
    db.studentSubjectEnrollment.findMany.mockResolvedValue([
      { classId: 10, subjectId: 1, subject: { name: 'Mathématiques' } },
      { classId: 20, subjectId: 2, subject: { name: 'Physique-Chimie' } },
      { classId: 30, subjectId: 3, subject: { name: 'العربية' } },
    ])
    db.classe.findMany.mockResolvedValue([
      { id: 10, subjectId: 1, name: 'M1' },
      { id: 20, subjectId: 2, name: 'P1' },
      { id: 30, subjectId: null, name: 'Langues' },
    ])
    db.classScheduleSlot.findMany.mockResolvedValue([
      lesson(1, 20, 'Physique-Chimie', 2),
      lesson(2, 10, 'Mathématiques', 0),
      lesson(3, 30, 'العَرَبِيَّة', 1),
      lesson(4, 30, 'الفرنسية', 3),
      lesson(5, 10, 'Anglais', 4),
      lesson(6, 30, 'العربية المتقدمة', 5),
    ])

    const result = await scheduleSlotsForStudent(1)
    expect(result.slots.map(slot => [slot.id, slot.className, slot.professor])).toEqual([
      [2, 'M1', teacher], [3, 'Langues', teacher], [1, 'P1', teacher],
    ])
    expect(db.studentSubjectEnrollment.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { studentId: 1, schoolYear: '2026-2027', status: 'ACTIVE' },
    }))
    expect(db.classScheduleSlot.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { classId: { in: [10, 20, 30] } },
    }))
  })
  it('distinguishes related language names and rejects groups dedicated to a different subject', () => {
    const enrollment = { subjectId: 3, subject: { name: 'Français avancé' } }
    expect(matchesEnrollmentSlot(enrollment, null, 'FRANCAIS AVANCE')).toBe(true)
    expect(matchesEnrollmentSlot(enrollment, null, 'Français')).toBe(false)
    expect(matchesEnrollmentSlot(enrollment, 6, 'Français avancé')).toBe(false)
  })
  it('keeps existing centre lessons attached when the subject is renamed', async () => {
    db.$transaction.mockImplementation((work: (tx: typeof db) => Promise<void>) => work(db))
    db.schoolSubject.findUnique.mockResolvedValue({ name: 'Français' })
    db.classScheduleSlot.findMany.mockResolvedValue([
      { subject: 'Français' }, { subject: 'FRANCAIS' }, { subject: 'Français avancé' },
    ])
    await updateSubject(3, { name: 'Français débutant' })
    expect(db.classScheduleSlot.updateMany).toHaveBeenCalledWith({
      where: {
        classe: { OR: [{ subjectId: 3 }, { subjectId: null, subjectEnrollments: { some: { subjectId: 3 } } }] },
        subject: { in: ['Français', 'FRANCAIS'] },
      },
      data: { subject: 'Français débutant' },
    })
  })
  it('does not restore the legacy timetable after all subjects are suspended', async () => {
    db.student.findUnique.mockResolvedValue({ id: 1, classId: 9 })
    db.studentSubjectEnrollment.findMany.mockResolvedValue([])
    db.studentSubjectEnrollment.count.mockResolvedValue(1)
    expect((await scheduleSlotsForStudent(1)).slots).toEqual([])
    expect(db.classScheduleSlot.findMany).not.toHaveBeenCalled()
  })
  it('has identical fallback rules in batch membership lookup', async () => {
    db.studentSubjectEnrollment.findMany
      .mockResolvedValueOnce([{ studentId: 1, classId: 9, status: 'SUSPENDED' }])
      .mockResolvedValueOnce([{ studentId: 1 }])
    const memberships = await scheduleClassIdsForStudents([
      { id: 1, classId: 9 },
      { id: 2, classId: 10 },
    ])
    expect(memberships.get(1)).toEqual([])
    expect(memberships.get(2)).toEqual([10])
  })
  it('counts current active enrollments once and excludes centre pupils from legacy pointers', async () => {
    db.student.findMany.mockResolvedValue([{ id: 7, classId: 3 }])
    db.studentSubjectEnrollment.findMany.mockResolvedValue([
      { studentId: 1, classId: 3 },
      { studentId: 1, classId: 3 },
      { studentId: 2, classId: 3 },
    ])
    expect((await occupiedSeatsByClass([3])).get(3)).toBe(3)
    expect(db.studentSubjectEnrollment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ schoolYear: '2026-2027', status: 'ACTIVE' }),
      })
    )
    expect(db.student.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ subjectEnrollments: { none: {} } }),
      })
    )
  })
})
