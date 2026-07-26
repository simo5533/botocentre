/**
 * Purge TOUTES les donnees scolaires de test :
 * eleves, parents, professeurs (personnel PROFESSEUR), classes, salles,
 * creneaux, notes, absences, paiements, messages, etc.
 *
 * CONSERVE : comptes Admin / SUPER_ADMIN / SCOLARITE / STAFF (pas les PROFESSEUR).
 *
 * Usage :
 *   npx tsx scripts/purge-all-school-data.ts
 *   npx tsx scripts/purge-all-school-data.ts --yes
 *
 * DANGER : irreversible. Ne pas lancer sur la prod sans confirmation explicite.
 */

import { config } from 'dotenv'
import { resolve } from 'path'

config({ path: resolve(process.cwd(), '.env.local') })
config({ path: resolve(process.cwd(), '.env') })

import { PrismaClient } from '@prisma/client'

const CONFIRM = process.argv.includes('--yes')
const prisma = new PrismaClient()

async function countAll() {
  const [
    students,
    parents,
    professors,
    classes,
    rooms,
    slots,
    grades,
  ] = await Promise.all([
    prisma.student.count(),
    prisma.parent.count(),
    prisma.admin.count({ where: { role: 'PROFESSEUR' } }),
    prisma.classe.count(),
    prisma.room.count(),
    prisma.classScheduleSlot.count(),
    prisma.studentGrade.count(),
  ])
  return { students, parents, professors, classes, rooms, slots, grades }
}

async function purge() {
  console.log('--- Comptage avant purge ---')
  console.log(await countAll())

  if (!CONFIRM) {
    console.log('\nRefus : ajoutez --yes pour confirmer la suppression.')
    console.log('Exemple : npx tsx scripts/purge-all-school-data.ts --yes')
    return
  }

  console.log('\nPurge en cours...')

  await prisma.$transaction(async (tx) => {
    // Orientation liens eleves
    await tx.orientationNotification.deleteMany({})
    await tx.orientationMeetingRequest.deleteMany({})
    await tx.orientationQuestion.deleteMany({})
    await tx.orientationUnderstandingStatus.deleteMany({})
    await tx.orientationReadStatus.deleteMany({})
    await tx.orientationAttachment.deleteMany({})
    await tx.orientationPost.deleteMany({})

    // Galerie
    await tx.galleryPhoto.deleteMany({})
    await tx.galleryAlbumClass.deleteMany({})
    await tx.galleryAlbum.deleteMany({})

    // Transport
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

    // Cantine / garde
    await tx.lunchGuardPayment.deleteMany({})
    await tx.lunchGuardEnrollment.deleteMany({})
    await tx.canteenReservation.deleteMany({})
    await tx.canteenSubscription.deleteMany({})
    await tx.weeklyMenu.deleteMany({})

    // Absences / retards / EDT
    await tx.classAbsence.deleteMany({})
    await tx.classStudentLateness.deleteMany({})
    await tx.classProfessorLateness.deleteMany({})
    await tx.classScheduleSlot.deleteMany({})
    await tx.classMessage.deleteMany({})

    // Notes / decisions / massar
    await tx.massarSyncQueue.deleteMany({})
    await tx.studentYearDecision.deleteMany({})
    await tx.studentGrade.deleteMany({})
    await tx.moduleGradeConfig.deleteMany({})
    await tx.moduleParAnnee.deleteMany({})
    await tx.professorDispo.deleteMany({})

    // Paiements / notifs / attestations / chat / prefs
    await tx.studentMonthlyPaymentEntry.deleteMany({})
    await tx.studentNotification.deleteMany({})
    await tx.parentNotification.deleteMany({})
    await tx.parentComplaint.deleteMany({})
    await tx.professorStudentReport.deleteMany({})
    await tx.attestationRequest.deleteMany({})
    await tx.chatMessage.deleteMany({})
    await tx.userPreferences.deleteMany({})
    await tx.lostFoundItem.deleteMany({})

    // Association parents
    await tx.associationEventRegistration.deleteMany({})
    await tx.associationEvent.deleteMany({})
    await tx.meeting.deleteMany({})
    await tx.associationMember.deleteMany({})
    await tx.parentAssociation.deleteMany({})

    // Archives
    await tx.archivedStudentSnapshot.deleteMany({})
    await tx.classRosterArchive.deleteMany({})

    // Eleves / parents / inscriptions
    await tx.studentEnrollmentRequest.deleteMany({})
    await tx.student.deleteMany({})
    await tx.parent.deleteMany({})

    // Classes / salles / calendrier
    await tx.classe.deleteMany({})
    await tx.room.deleteMany({})
    await tx.calendarEvent.deleteMany({})

    // Professeurs uniquement (garder ADMIN / SUPER_ADMIN / SCOLARITE / STAFF)
    await tx.adminNotification.deleteMany({
      where: { admin: { role: 'PROFESSEUR' } },
    }).catch(async () => {
      // si relation filtre non supporté : supprimer notifs orphelines après
    })
    await tx.admin.deleteMany({ where: { role: 'PROFESSEUR' } })

    // KB / audit optionnel : on garde AppConfig et admins non-prof
    // await tx.knowledgeChunk.deleteMany({})
    // await tx.knowledgeDocument.deleteMany({})
    // await tx.auditLog.deleteMany({})
  }, { timeout: 120_000 })

  // Nettoyage notifs admin orphelines eventuelles
  try {
    await prisma.adminNotification.deleteMany({
      where: { adminId: { notIn: (await prisma.admin.findMany({ select: { id: true } })).map((a) => a.id) } },
    })
  } catch {
    /* ignore */
  }

  console.log('\n--- Comptage apres purge ---')
  console.log(await countAll())
  const adminsLeft = await prisma.admin.findMany({
    select: { id: true, email: true, role: true },
    orderBy: { id: 'asc' },
  })
  console.log('\nComptes admin conserves :')
  for (const a of adminsLeft) console.log(`- ${a.email} (${a.role})`)
  console.log('\nPurge terminee.')
}

purge()
  .catch((e) => {
    console.error('Echec purge :', e instanceof Error ? e.message : e)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
