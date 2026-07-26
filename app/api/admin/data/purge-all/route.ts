/**
 * POST /api/admin/data/purge-all
 * Supprime eleves, parents, professeurs, classes, salles, EDT, notes, paiements, etc.
 * Conserve les comptes ADMIN / SUPER_ADMIN / SCOLARITE / STAFF.
 * Ignore les tables absentes (migrations pas encore appliquees).
 *
 * Body: { "confirm": "SUPPRIMER_TOUTES_LES_DONNEES" }
 */

import { type NextRequest } from 'next/server'
import { Prisma } from '@prisma/client'
import { requireSuperAdmin } from '@/lib/admin-auth'
import { prisma } from '@/database/db'
import { successResponse, errorResponse } from '@/lib/api-response'
import { logger } from '@/lib/logger'

export const runtime = 'nodejs'
export const maxDuration = 120

const CONFIRM_PHRASE = 'SUPPRIMER_TOUTES_LES_DONNEES'

function isMissingTableError(e: unknown): boolean {
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2021') return true
  const msg = e instanceof Error ? e.message : String(e)
  return /does not exist|n'existe pas|relation .* does not exist|table .* does not exist/i.test(msg)
}

async function safeDeleteMany(
  label: string,
  fn: () => Promise<unknown>,
  skipped: string[],
): Promise<void> {
  try {
    await fn()
  } catch (e) {
    if (isMissingTableError(e)) {
      skipped.push(label)
      logger.warn('[admin/data/purge-all] Table absente, etape ignoree', { label })
      return
    }
    throw e
  }
}

async function safeCount(fn: () => Promise<number>): Promise<number> {
  try {
    return await fn()
  } catch {
    return 0
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireSuperAdmin()

    const body = (await req.json().catch(() => ({}))) as { confirm?: string }
    if (body?.confirm !== CONFIRM_PHRASE) {
      return errorResponse(
        `Confirmation invalide. Envoyez { "confirm": "${CONFIRM_PHRASE}" }.`,
        400,
      )
    }

    const before = {
      students: await safeCount(() => prisma.student.count()),
      parents: await safeCount(() => prisma.parent.count()),
      professors: await safeCount(() => prisma.admin.count({ where: { role: 'PROFESSEUR' } })),
      classes: await safeCount(() => prisma.classe.count()),
      rooms: await safeCount(() => prisma.room.count()),
    }

    const skipped: string[] = []

    // Pas de grosse transaction : une table manquante ne doit pas tout faire echouer
    await safeDeleteMany('orientationNotification', () => prisma.orientationNotification.deleteMany({}), skipped)
    await safeDeleteMany('orientationMeetingRequest', () => prisma.orientationMeetingRequest.deleteMany({}), skipped)
    await safeDeleteMany('orientationQuestion', () => prisma.orientationQuestion.deleteMany({}), skipped)
    await safeDeleteMany('orientationUnderstandingStatus', () => prisma.orientationUnderstandingStatus.deleteMany({}), skipped)
    await safeDeleteMany('orientationReadStatus', () => prisma.orientationReadStatus.deleteMany({}), skipped)
    await safeDeleteMany('orientationAttachment', () => prisma.orientationAttachment.deleteMany({}), skipped)
    await safeDeleteMany('orientationPost', () => prisma.orientationPost.deleteMany({}), skipped)

    await safeDeleteMany('galleryPhoto', () => prisma.galleryPhoto.deleteMany({}), skipped)
    await safeDeleteMany('galleryAlbumClass', () => prisma.galleryAlbumClass.deleteMany({}), skipped)
    await safeDeleteMany('galleryAlbum', () => prisma.galleryAlbum.deleteMany({}), skipped)

    await safeDeleteMany('transportNotification', () => prisma.transportNotification.deleteMany({}), skipped)
    await safeDeleteMany('parentNotificationToken', () => prisma.parentNotificationToken.deleteMany({}), skipped)
    await safeDeleteMany('transportLocation', () => prisma.transportLocation.deleteMany({}), skipped)
    await safeDeleteMany('transportTrip', () => prisma.transportTrip.deleteMany({}), skipped)
    await safeDeleteMany('routeStudent', () => prisma.routeStudent.deleteMany({}), skipped)
    await safeDeleteMany('transportRoute', () => prisma.transportRoute.deleteMany({}), skipped)
    await safeDeleteMany('busTransport', () => prisma.busTransport.deleteMany({}), skipped)
    await safeDeleteMany('studentTransportHebergementChoice', () => prisma.studentTransportHebergementChoice.deleteMany({}), skipped)
    await safeDeleteMany('studentTransportChoice', () => prisma.studentTransportChoice.deleteMany({}), skipped)
    await safeDeleteMany('transportPlan', () => prisma.transportPlan.deleteMany({}), skipped)

    await safeDeleteMany('lunchGuardPayment', () => prisma.lunchGuardPayment.deleteMany({}), skipped)
    await safeDeleteMany('lunchGuardEnrollment', () => prisma.lunchGuardEnrollment.deleteMany({}), skipped)
    await safeDeleteMany('canteenReservation', () => prisma.canteenReservation.deleteMany({}), skipped)
    await safeDeleteMany('canteenSubscription', () => prisma.canteenSubscription.deleteMany({}), skipped)
    await safeDeleteMany('weeklyMenu', () => prisma.weeklyMenu.deleteMany({}), skipped)

    await safeDeleteMany('classAbsence', () => prisma.classAbsence.deleteMany({}), skipped)
    await safeDeleteMany('classStudentLateness', () => prisma.classStudentLateness.deleteMany({}), skipped)
    await safeDeleteMany('classProfessorLateness', () => prisma.classProfessorLateness.deleteMany({}), skipped)
    await safeDeleteMany('classScheduleSlot', () => prisma.classScheduleSlot.deleteMany({}), skipped)
    await safeDeleteMany('classMessage', () => prisma.classMessage.deleteMany({}), skipped)

    await safeDeleteMany('massarSyncQueue', () => prisma.massarSyncQueue.deleteMany({}), skipped)
    await safeDeleteMany('studentYearDecision', () => prisma.studentYearDecision.deleteMany({}), skipped)
    await safeDeleteMany('studentGrade', () => prisma.studentGrade.deleteMany({}), skipped)
    await safeDeleteMany('moduleGradeConfig', () => prisma.moduleGradeConfig.deleteMany({}), skipped)
    await safeDeleteMany('moduleParAnnee', () => prisma.moduleParAnnee.deleteMany({}), skipped)
    await safeDeleteMany('professorDispo', () => prisma.professorDispo.deleteMany({}), skipped)

    await safeDeleteMany('studentMonthlyPaymentEntry', () => prisma.studentMonthlyPaymentEntry.deleteMany({}), skipped)
    await safeDeleteMany('studentNotification', () => prisma.studentNotification.deleteMany({}), skipped)
    await safeDeleteMany('parentNotification', () => prisma.parentNotification.deleteMany({}), skipped)
    await safeDeleteMany('parentComplaint', () => prisma.parentComplaint.deleteMany({}), skipped)
    await safeDeleteMany('professorStudentReport', () => prisma.professorStudentReport.deleteMany({}), skipped)
    await safeDeleteMany('attestationRequest', () => prisma.attestationRequest.deleteMany({}), skipped)
    await safeDeleteMany('chatMessage', () => prisma.chatMessage.deleteMany({}), skipped)
    await safeDeleteMany('userPreferences', () => prisma.userPreferences.deleteMany({}), skipped)
    await safeDeleteMany('lostFoundItem', () => prisma.lostFoundItem.deleteMany({}), skipped)

    await safeDeleteMany('associationEventRegistration', () => prisma.associationEventRegistration.deleteMany({}), skipped)
    await safeDeleteMany('associationEvent', () => prisma.associationEvent.deleteMany({}), skipped)
    await safeDeleteMany('meeting', () => prisma.meeting.deleteMany({}), skipped)
    await safeDeleteMany('associationMember', () => prisma.associationMember.deleteMany({}), skipped)
    await safeDeleteMany('parentAssociation', () => prisma.parentAssociation.deleteMany({}), skipped)

    await safeDeleteMany('archivedStudentSnapshot', () => prisma.archivedStudentSnapshot.deleteMany({}), skipped)
    await safeDeleteMany('classRosterArchive', () => prisma.classRosterArchive.deleteMany({}), skipped)

    await safeDeleteMany('studentEnrollmentRequest', () => prisma.studentEnrollmentRequest.deleteMany({}), skipped)
    await safeDeleteMany('student', () => prisma.student.deleteMany({}), skipped)
    await safeDeleteMany('parent', () => prisma.parent.deleteMany({}), skipped)

    await safeDeleteMany('classe', () => prisma.classe.deleteMany({}), skipped)
    await safeDeleteMany('room', () => prisma.room.deleteMany({}), skipped)
    await safeDeleteMany('calendarEvent', () => prisma.calendarEvent.deleteMany({}), skipped)

    await safeDeleteMany('admin PROFESSEUR', () => prisma.admin.deleteMany({ where: { role: 'PROFESSEUR' } }), skipped)

    const after = {
      students: await safeCount(() => prisma.student.count()),
      parents: await safeCount(() => prisma.parent.count()),
      professors: await safeCount(() => prisma.admin.count({ where: { role: 'PROFESSEUR' } })),
      classes: await safeCount(() => prisma.classe.count()),
      rooms: await safeCount(() => prisma.room.count()),
    }

    logger.warn('[admin/data/purge-all] School data purged', { before, after, skipped })

    return successResponse({
      message:
        'Données scolaires supprimées (élèves, parents, professeurs, classes, salles, EDT, notes, paiements…). Comptes ADMIN conservés.' +
        (skipped.length ? ` (${skipped.length} table(s) absente(s) ignoree(s))` : ''),
      before,
      after,
      skippedTables: skipped,
    })
  } catch (e) {
    logger.error('[admin/data/purge-all] Error', { error: e })
    return errorResponse(e instanceof Error ? e.message : 'Erreur lors de la purge', 500)
  }
}
