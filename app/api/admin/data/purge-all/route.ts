/**
 * POST /api/admin/data/purge-all
 * Supprime eleves, parents, professeurs, classes, salles, EDT, notes, paiements, etc.
 * Conserve les comptes ADMIN / SUPER_ADMIN / SCOLARITE / STAFF.
 *
 * Body: { "confirm": "SUPPRIMER_TOUTES_LES_DONNEES" }
 */

import { type NextRequest } from 'next/server'
import { requireSuperAdmin } from '@/lib/admin-auth'
import { prisma } from '@/database/db'
import { successResponse, errorResponse } from '@/lib/api-response'
import { logger } from '@/lib/logger'

export const runtime = 'nodejs'
export const maxDuration = 120

const CONFIRM_PHRASE = 'SUPPRIMER_TOUTES_LES_DONNEES'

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
      students: await prisma.student.count(),
      parents: await prisma.parent.count(),
      professors: await prisma.admin.count({ where: { role: 'PROFESSEUR' } }),
      classes: await prisma.classe.count(),
      rooms: await prisma.room.count(),
    }

    await prisma.$transaction(
      async (tx) => {
        await tx.orientationNotification.deleteMany({})
        await tx.orientationMeetingRequest.deleteMany({})
        await tx.orientationQuestion.deleteMany({})
        await tx.orientationUnderstandingStatus.deleteMany({})
        await tx.orientationReadStatus.deleteMany({})
        await tx.orientationAttachment.deleteMany({})
        await tx.orientationPost.deleteMany({})

        await tx.galleryPhoto.deleteMany({})
        await tx.galleryAlbumClass.deleteMany({})
        await tx.galleryAlbum.deleteMany({})

        await tx.transportNotification.deleteMany({})
        await tx.parentNotificationToken.deleteMany({})
        await tx.transportLocation.deleteMany({})
        await tx.transportTrip.deleteMany({})
        await tx.routeStudent.deleteMany({})
        await tx.transportRoute.deleteMany({})
        await tx.busTransport.deleteMany({})
        await tx.studentTransportHebergementChoice.deleteMany({})
        await tx.studentTransportChoice.deleteMany({})
        await tx.transportPlan.deleteMany({})

        await tx.lunchGuardPayment.deleteMany({})
        await tx.lunchGuardEnrollment.deleteMany({})
        await tx.canteenReservation.deleteMany({})
        await tx.canteenSubscription.deleteMany({})
        await tx.weeklyMenu.deleteMany({})

        await tx.classAbsence.deleteMany({})
        await tx.classStudentLateness.deleteMany({})
        await tx.classProfessorLateness.deleteMany({})
        await tx.classScheduleSlot.deleteMany({})
        await tx.classMessage.deleteMany({})

        await tx.massarSyncQueue.deleteMany({})
        await tx.studentYearDecision.deleteMany({})
        await tx.studentGrade.deleteMany({})
        await tx.moduleGradeConfig.deleteMany({})
        await tx.moduleParAnnee.deleteMany({})
        await tx.professorDispo.deleteMany({})

        await tx.studentMonthlyPaymentEntry.deleteMany({})
        await tx.studentNotification.deleteMany({})
        await tx.parentNotification.deleteMany({})
        await tx.parentComplaint.deleteMany({})
        await tx.professorStudentReport.deleteMany({})
        await tx.attestationRequest.deleteMany({})
        await tx.chatMessage.deleteMany({})
        await tx.userPreferences.deleteMany({})
        await tx.lostFoundItem.deleteMany({})

        await tx.associationEventRegistration.deleteMany({})
        await tx.associationEvent.deleteMany({})
        await tx.meeting.deleteMany({})
        await tx.associationMember.deleteMany({})
        await tx.parentAssociation.deleteMany({})

        await tx.archivedStudentSnapshot.deleteMany({})
        await tx.classRosterArchive.deleteMany({})

        await tx.studentEnrollmentRequest.deleteMany({})
        await tx.student.deleteMany({})
        await tx.parent.deleteMany({})

        await tx.classe.deleteMany({})
        await tx.room.deleteMany({})
        await tx.calendarEvent.deleteMany({})

        await tx.admin.deleteMany({ where: { role: 'PROFESSEUR' } })
      },
      { timeout: 120_000 },
    )

    const after = {
      students: await prisma.student.count(),
      parents: await prisma.parent.count(),
      professors: await prisma.admin.count({ where: { role: 'PROFESSEUR' } }),
      classes: await prisma.classe.count(),
      rooms: await prisma.room.count(),
    }

    logger.warn('[admin/data/purge-all] School data purged', { before, after })

    return successResponse({
      message:
        'Données scolaires supprimées (élèves, parents, professeurs, classes, salles, EDT, notes, paiements…). Comptes ADMIN conservés.',
      before,
      after,
    })
  } catch (e) {
    logger.error('[admin/data/purge-all] Error', { error: e })
    return errorResponse(e instanceof Error ? e.message : 'Erreur lors de la purge', 500)
  }
}
