import { prisma } from '@/database/db'
import { getCurrentSchoolYear } from '@/lib/school-year'
import { listInvoices } from '@/lib/centre/billing'
import { matchesEnrollmentSlot } from '@/lib/subjects/groups'

export async function getStudentCentreDossier(studentId: number) {
  const schoolYear = await getCurrentSchoolYear(prisma)
  const [enrollments, invoices] = await Promise.all([
    prisma.studentSubjectEnrollment.findMany({
      where: { studentId, schoolYear },
      include: {
        subject: { select: { name: true } },
        classe: {
          select: {
            name: true,
            subjectId: true,
            scheduleSlots: {
              orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }, { id: 'asc' }],
              select: {
                subject: true,
                dayOfWeek: true,
                startTime: true,
                endTime: true,
                room: true,
                professor: { select: { firstName: true, lastName: true } },
              },
            },
          },
        },
      },
    }),
    listInvoices({ studentId }),
  ])
  return {
    schoolYear,
    enrollments: enrollments.map(e => ({
      id: e.id,
      subjectName: e.subject.name,
      status: e.status,
      feeAmount: e.feeAmount.toString(),
      group: e.classe && {
        name: e.classe.name,
        scheduleSlots: e.status === 'ACTIVE'
          ? e.classe.scheduleSlots.filter(slot => matchesEnrollmentSlot(e, e.classe!.subjectId, slot.subject))
          : [],
      },
    })),
    invoices,
  }
}
