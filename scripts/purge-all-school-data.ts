/**
 * Purge donnees scolaires — ignore les tables absentes (P2021).
 * Usage : npx tsx scripts/purge-all-school-data.ts --yes
 */

import { config } from 'dotenv'
import { resolve } from 'path'

config({ path: resolve(process.cwd(), '.env.local') })
config({ path: resolve(process.cwd(), '.env') })

import { Prisma, PrismaClient } from '@prisma/client'

const CONFIRM = process.argv.includes('--yes')
const prisma = new PrismaClient()

function isMissingTableError(e: unknown): boolean {
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2021') return true
  const msg = e instanceof Error ? e.message : String(e)
  return /does not exist|relation .* does not exist|table .* does not exist/i.test(msg)
}

async function safe(label: string, fn: () => Promise<unknown>) {
  try {
    await fn()
    console.log('OK', label)
  } catch (e) {
    if (isMissingTableError(e)) {
      console.log('SKIP (table absente)', label)
      return
    }
    throw e
  }
}

async function countSafe(fn: () => Promise<number>) {
  try {
    return await fn()
  } catch {
    return 0
  }
}

async function purge() {
  console.log('Avant:', {
    students: await countSafe(() => prisma.student.count()),
    parents: await countSafe(() => prisma.parent.count()),
    professors: await countSafe(() => prisma.admin.count({ where: { role: 'PROFESSEUR' } })),
    classes: await countSafe(() => prisma.classe.count()),
    rooms: await countSafe(() => prisma.room.count()),
  })

  if (!CONFIRM) {
    console.log('Ajoutez --yes pour confirmer.')
    return
  }

  await safe('orientationNotification', () => prisma.orientationNotification.deleteMany({}))
  await safe('orientationMeetingRequest', () => prisma.orientationMeetingRequest.deleteMany({}))
  await safe('orientationQuestion', () => prisma.orientationQuestion.deleteMany({}))
  await safe('orientationUnderstandingStatus', () => prisma.orientationUnderstandingStatus.deleteMany({}))
  await safe('orientationReadStatus', () => prisma.orientationReadStatus.deleteMany({}))
  await safe('orientationAttachment', () => prisma.orientationAttachment.deleteMany({}))
  await safe('orientationPost', () => prisma.orientationPost.deleteMany({}))
  await safe('galleryPhoto', () => prisma.galleryPhoto.deleteMany({}))
  await safe('galleryAlbumClass', () => prisma.galleryAlbumClass.deleteMany({}))
  await safe('galleryAlbum', () => prisma.galleryAlbum.deleteMany({}))
  await safe('transportNotification', () => prisma.transportNotification.deleteMany({}))
  await safe('parentNotificationToken', () => prisma.parentNotificationToken.deleteMany({}))
  await safe('transportLocation', () => prisma.transportLocation.deleteMany({}))
  await safe('transportTrip', () => prisma.transportTrip.deleteMany({}))
  await safe('routeStudent', () => prisma.routeStudent.deleteMany({}))
  await safe('transportRoute', () => prisma.transportRoute.deleteMany({}))
  await safe('busTransport', () => prisma.busTransport.deleteMany({}))
  await safe('studentTransportHebergementChoice', () => prisma.studentTransportHebergementChoice.deleteMany({}))
  await safe('studentTransportChoice', () => prisma.studentTransportChoice.deleteMany({}))
  await safe('transportPlan', () => prisma.transportPlan.deleteMany({}))
  await safe('lunchGuardPayment', () => prisma.lunchGuardPayment.deleteMany({}))
  await safe('lunchGuardEnrollment', () => prisma.lunchGuardEnrollment.deleteMany({}))
  await safe('canteenReservation', () => prisma.canteenReservation.deleteMany({}))
  await safe('canteenSubscription', () => prisma.canteenSubscription.deleteMany({}))
  await safe('weeklyMenu', () => prisma.weeklyMenu.deleteMany({}))
  await safe('classAbsence', () => prisma.classAbsence.deleteMany({}))
  await safe('classStudentLateness', () => prisma.classStudentLateness.deleteMany({}))
  await safe('classProfessorLateness', () => prisma.classProfessorLateness.deleteMany({}))
  await safe('classScheduleSlot', () => prisma.classScheduleSlot.deleteMany({}))
  await safe('classMessage', () => prisma.classMessage.deleteMany({}))
  await safe('massarSyncQueue', () => prisma.massarSyncQueue.deleteMany({}))
  await safe('studentYearDecision', () => prisma.studentYearDecision.deleteMany({}))
  await safe('studentGrade', () => prisma.studentGrade.deleteMany({}))
  await safe('moduleGradeConfig', () => prisma.moduleGradeConfig.deleteMany({}))
  await safe('moduleParAnnee', () => prisma.moduleParAnnee.deleteMany({}))
  await safe('professorDispo', () => prisma.professorDispo.deleteMany({}))
  await safe('studentMonthlyPaymentEntry', () => prisma.studentMonthlyPaymentEntry.deleteMany({}))
  await safe('studentNotification', () => prisma.studentNotification.deleteMany({}))
  await safe('parentNotification', () => prisma.parentNotification.deleteMany({}))
  await safe('parentComplaint', () => prisma.parentComplaint.deleteMany({}))
  await safe('professorStudentReport', () => prisma.professorStudentReport.deleteMany({}))
  await safe('attestationRequest', () => prisma.attestationRequest.deleteMany({}))
  await safe('chatMessage', () => prisma.chatMessage.deleteMany({}))
  await safe('userPreferences', () => prisma.userPreferences.deleteMany({}))
  await safe('lostFoundItem', () => prisma.lostFoundItem.deleteMany({}))
  await safe('associationEventRegistration', () => prisma.associationEventRegistration.deleteMany({}))
  await safe('associationEvent', () => prisma.associationEvent.deleteMany({}))
  await safe('meeting', () => prisma.meeting.deleteMany({}))
  await safe('associationMember', () => prisma.associationMember.deleteMany({}))
  await safe('parentAssociation', () => prisma.parentAssociation.deleteMany({}))
  await safe('archivedStudentSnapshot', () => prisma.archivedStudentSnapshot.deleteMany({}))
  await safe('classRosterArchive', () => prisma.classRosterArchive.deleteMany({}))
  await safe('studentEnrollmentRequest', () => prisma.studentEnrollmentRequest.deleteMany({}))
  await safe('student', () => prisma.student.deleteMany({}))
  await safe('parent', () => prisma.parent.deleteMany({}))
  await safe('classe', () => prisma.classe.deleteMany({}))
  await safe('room', () => prisma.room.deleteMany({}))
  await safe('calendarEvent', () => prisma.calendarEvent.deleteMany({}))
  await safe('admin PROFESSEUR', () => prisma.admin.deleteMany({ where: { role: 'PROFESSEUR' } }))

  console.log('Apres:', {
    students: await countSafe(() => prisma.student.count()),
    parents: await countSafe(() => prisma.parent.count()),
    professors: await countSafe(() => prisma.admin.count({ where: { role: 'PROFESSEUR' } })),
    classes: await countSafe(() => prisma.classe.count()),
    rooms: await countSafe(() => prisma.room.count()),
  })
  console.log('Purge terminee.')
}

purge()
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
