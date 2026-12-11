import { archiveStudent } from "@/lib/centre/archive-student"
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { prisma } from '@/database/db'
import { enrollStudentInSubject, updateSubjectEnrollment } from '@/lib/subjects/enrollment'
import { createCentreSlot, generateCentreSchedule } from '@/lib/centre/scheduling'
import {
  generateInvoices,
  listInvoices,
  recordInvoicePayment,
  reconcileHistoricPayment,
  sendPaymentReminders,
} from '@/lib/centre/billing'
import { scheduleSlotsForStudent, occupiedSeats } from '@/lib/subjects/groups'
import { getStudentCentreDossier } from '@/lib/centre/student-dossier'
import { centreDate } from '@/lib/centre/rules'
import { receiptPdf } from '@/lib/centre/receipt'

async function main() {
  const url = new URL(process.env.DATABASE_URL!)
  assert.match(url.searchParams.get('schema') ?? '', /^centre_test_\d+$/)
  const month = centreDate().slice(0, 7)
  const y = Number(month.slice(0, 4)),
    m = Number(month.slice(5)),
    year = m >= 9 ? `${y}-${y + 1}` : `${y - 1}-${y}`
  await prisma.appConfig.create({ data: { key: 'currentSchoolYear', value: year } })
  await prisma.appConfig.create({
    data: {
      key: 'centreBilling',
      value: JSON.stringify({ dueDay: 1, beforeDays: 3, repeatDays: 7, automatic: false }),
    },
  })
  const admin = await prisma.admin.create({
    data: { email: 'admin@test.invalid', password: 'test', role: 'ADMIN' },
  })
  const teachers = await Promise.all(
    [1, 2].map(n =>
      prisma.admin.create({
        data: { email: `prof${n}@test.invalid`, password: 'test', role: 'PROFESSEUR' },
      })
    )
  )
  const parent = await prisma.parent.create({
    data: { email: 'parent@test.invalid', password: 'test' },
  })
  const students = await Promise.all(
    [1, 2, 3].map(n =>
      prisma.student.create({
        data: {
          email: `student${n}@test.invalid`,
          password: 'test',
          firstName: `Eleve${n}`,
          lastName: 'Test',
          filiere: 'Collège',
          annee: '3ème année collège',
          parentId: n === 1 ? parent.id : null,
        },
      })
    )
  )
  const subjects = await Promise.all(
    ['Mathématiques', 'Physique-Chimie'].map((name, i) =>
      prisma.schoolSubject.create({
        data: {
          name,
          offers: { create: { annee: '3ème année collège', filiere: '' } },
          tariffs: {
            create: { annee: '3ème année collège', filiere: '', schoolYear: year, amount: 300 },
          },
          teachers: { create: { professorId: teachers[i].id } },
        },
      })
    )
  )
  const groups = await Promise.all(
    subjects.map((s, i) =>
      prisma.classe.create({
        data: {
          name: `Groupe ${i}`,
          subjectId: s.id,
          annee: '3ème année collège',
          filiere: 'Collège',
          schoolYear: year,
          capacity: i === 0 ? 1 : 20,
        },
      })
    )
  )
  await prisma.room.createMany({
    data: [
      { name: 'Salle A', capacity: 20 },
      { name: 'Salle B', capacity: 20 },
    ],
  })
  const enroll = await enrollStudentInSubject({
    studentId: students[0].id,
    subjectId: subjects[0].id,
    classId: groups[0].id,
  })
  assert.equal(await occupiedSeats(groups[0].id), 1)
  await assert.rejects(
    enrollStudentInSubject({
      studentId: students[1].id,
      subjectId: subjects[0].id,
      classId: groups[0].id,
    }),
    /complet/
  )
  console.log('PASS capacity and explicit enrollment')

  await createCentreSlot({
    classId: groups[0].id,
    dayOfWeek: 0,
    startTime: '18:00',
    endTime: '19:00',
    subject: subjects[0].name,
    professorId: teachers[0].id,
    room: 'Salle A',
  })
  for (const conflict of [
    { professorId: teachers[1].id, room: 'Salle A', expected: /salle/i },
    { professorId: teachers[0].id, room: 'Salle B', expected: /professeur a déjà/i },
  ]) {
    if (conflict.professorId === teachers[0].id) {
      await prisma.schoolSubjectTeacher.create({ data: { professorId: teachers[0].id, subjectId: subjects[1].id } })
    }
    await assert.rejects(createCentreSlot({
      classId: groups[1].id, dayOfWeek: 0, startTime: '18:30', endTime: '19:30',
      subject: subjects[1].name, professorId: conflict.professorId, room: conflict.room,
    }), conflict.expected)
  }
  console.log('PASS independent teacher and room double-booking guards')
  const physics = await enrollStudentInSubject({
    studentId: students[0].id,
    subjectId: subjects[1].id,
    classId: groups[1].id,
  })
  await assert.rejects(
    createCentreSlot({
      classId: groups[1].id,
      dayOfWeek: 0,
      startTime: '18:30',
      endTime: '19:30',
      subject: subjects[1].name,
      professorId: teachers[1].id,
      room: 'Salle B',
    }),
    /élève/
  )
  await createCentreSlot({
    classId: groups[1].id,
    dayOfWeek: 0,
    startTime: '19:00',
    endTime: '20:00',
    subject: subjects[1].name,
    professorId: teachers[1].id,
    room: 'Salle B',
  })
  assert.equal((await scheduleSlotsForStudent(students[0].id)).slots.length, 2)
  await assert.rejects(generateCentreSchedule(groups[0].id), /déjà un planning/)
  assert.equal(await prisma.classScheduleSlot.count({ where: { classId: groups[0].id } }), 1)
  console.log('PASS conflicts, adjacent slots, and preservation of existing schedule')

  await updateSubjectEnrollment(physics.enrollmentId, { status: 'SUSPENDED' })
  assert.equal((await scheduleSlotsForStudent(students[0].id)).slots.length, 1)
  await updateSubjectEnrollment(enroll.enrollmentId, { status: 'SUSPENDED' })
  assert.equal((await scheduleSlotsForStudent(students[0].id)).slots.length, 0)
  await updateSubjectEnrollment(enroll.enrollmentId, { status: 'ACTIVE' })
  await updateSubjectEnrollment(physics.enrollmentId, { status: 'ACTIVE' })
  console.log('PASS independent suspension and no legacy timetable fallback')

  const first = await generateInvoices(month),
    second = await generateInvoices(month)
  assert.equal(first.created, 2)
  assert.equal(second.created, 0)
  let invoices = await listInvoices({ studentId: students[0].id })
  const invoice = invoices[0]
  const request = {
    invoiceId: invoice.id,
    amount: 100,
    remise: 20,
    paymentMethod: 'CASH',
    requestKey: randomUUID(),
    adminId: admin.id,
  }
  const payment = await recordInvoicePayment(request)
  assert.deepEqual(await recordInvoicePayment(request), payment)
  assert.equal(await prisma.studentMonthlyPaymentEntry.count(), 1)
  invoices = await listInvoices({ id: invoice.id })
  assert.equal(invoices[0].remaining, 180)
  await assert.rejects(
    recordInvoicePayment({ ...request, requestKey: randomUUID(), amount: 181, remise: 0 }),
    /dépasser/
  )
  const pdf = await receiptPdf(payment.id)
  assert.ok(pdf)
  assert.equal(Buffer.from(pdf!.bytes).subarray(0, 4).toString(), '%PDF')
  console.log(
    'PASS immutable invoices, instalments, discounts, idempotent cash, overpayment guard and PDF receipt'
  )

  const now = new Date(`${month}-15T12:00:00Z`)
  const sent = await sendPaymentReminders(now),
    again = await sendPaymentReminders(now)
  assert.equal(sent.sent, 2)
  assert.equal(again.sent, 0)
  assert.equal(await prisma.parentNotification.count(), 2)
  await recordInvoicePayment({ ...request, requestKey: randomUUID(), amount: 180, remise: 0 })
  assert.equal((await sendPaymentReminders(new Date(`${month}-25T12:00:00Z`))).sent, 1)
  console.log(
    'PASS portal reminders, parent notification, deduplication and settlement suppression'
  )

  await enrollStudentInSubject({ studentId: students[1].id, subjectId: subjects[0].id })
  await enrollStudentInSubject({ studentId: students[1].id, subjectId: subjects[1].id })
  const historic = await prisma.studentMonthlyPaymentEntry.create({
    data: {
      studentId: students[1].id,
      yearMonth: month,
      amount: 450,
      remise: 50,
      paymentMethod: 'CASH',
    },
  })
  await generateInvoices(month)
  assert.equal((await sendPaymentReminders(now)).sent, 0)
  await reconcileHistoricPayment(historic.id)
  const reconciled = await listInvoices({ studentId: students[1].id })
  assert.equal(
    reconciled.reduce((s, i) => s + i.remaining, 0),
    100
  )
  assert.equal(
    await prisma.studentMonthlyPaymentEntry.count({ where: { studentId: students[1].id } }),
    1
  )
  assert.ok(await receiptPdf(historic.id))
  console.log('PASS historical reconciliation across two subjects without duplicating cash')

  const spare = await prisma.classe.create({
    data: {
      name: 'Last seat',
      subjectId: subjects[0].id,
      annee: '3ème année collège',
      capacity: 1,
      schoolYear: year,
    },
  })
  const contenders = await Promise.allSettled(
    [students[1], students[2]].map(s =>
      enrollStudentInSubject({ studentId: s.id, subjectId: subjects[0].id, classId: spare.id })
    )
  )
  assert.equal(contenders.filter(r => r.status === 'fulfilled').length, 1)
  assert.equal(await occupiedSeats(spare.id), 1)
  console.log('PASS concurrent last-seat allocation')
  const language = await prisma.schoolSubject.create({
    data: { name: 'Anglais', offers: { create: { annee: '3ème année collège', filiere: '' } },
      tariffs: { create: { annee: '3ème année collège', filiere: '', schoolYear: year, amount: 200 } } },
  })
  const mixed = await prisma.classe.create({ data: { name: 'Ateliers', schoolYear: year, annee: '3ème année collège' } })
  await prisma.classScheduleSlot.createMany({ data: ['Anglais', 'Français'].map((subject, i) => ({
    classId: mixed.id, subject, dayOfWeek: i === 0 ? 2 : 0, startTime: '18:00', endTime: '19:00',
  })) })
  const learner = students[0].id
  await enrollStudentInSubject({ studentId: learner, subjectId: language.id, classId: mixed.id })
  const timetable = await scheduleSlotsForStudent(learner)
  assert.deepEqual(timetable.slots.map(s => s.subject), ['Mathématiques', 'Physique-Chimie', 'Anglais'])
  const dossier = await getStudentCentreDossier(learner)
  assert.deepEqual(dossier.enrollments.find(e => e.subjectName === 'Anglais')?.group?.scheduleSlots.map(s => s.subject), ['Anglais'])
  console.log('PASS chosen language in a mixed group alongside maths and physics')
  const oldInvoices = await listInvoices({ studentId: learner })
  const before = await prisma.studentMonthlyPaymentEntry.count({ where: { studentId: learner } })
  await archiveStudent(learner, admin.id)
  await archiveStudent(learner, admin.id)
  assert.ok((await prisma.student.findUniqueOrThrow({ where: { id: learner } })).archivedAt)
  assert.deepEqual(await listInvoices({ studentId: learner }), oldInvoices)
  assert.equal(await prisma.studentMonthlyPaymentEntry.count({ where: { studentId: learner } }), before)
  assert.equal((await scheduleSlotsForStudent(learner)).slots.length, 0)
  assert.equal(await prisma.auditLog.count({ where: { action: 'ARCHIVE_STUDENT', entityId: learner } }), 1)
  await assert.rejects(enrollStudentInSubject({ studentId: learner, subjectId: language.id }), /archivé/)
  console.log('PASS student archive preserves invoices and payments and closes active enrolments')
  console.log('All centre PostgreSQL integration checks passed.')
}
main()
  .catch(e => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
    process.exit(process.exitCode ?? 0)
  })
