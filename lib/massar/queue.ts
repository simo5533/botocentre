import { prisma } from '@/database/db'
import { logger } from '@/lib/logger'
import { getMassarConfig } from '@/lib/massar/config'
import {
  MASSAR_ENTITY,
  MASSAR_SYNC_STATUS,
  type MassarEntityType,
  type MassarSyncStatus,
} from '@/lib/massar/constants'
import {
  pushToMassarApi,
  type MassarOutboundPayload,
} from '@/lib/massar/sync-client'

/** Enregistre une absence et tente la synchro MASSAR. */
export async function enqueueMassarAbsence(
  absenceId: number,
  action: 'CREATE' | 'DELETE'
): Promise<void> {
  const absence = await prisma.classAbsence.findUnique({
    where: { id: absenceId },
    include: {
      student: {
        select: { id: true, codeMassar: true, registrationNumber: true },
      },
      slot: {
        include: { classe: { select: { name: true } } },
      },
    },
  })
  if (!absence) return

  await enqueueMassarAbsencePayload({
    absenceId,
    studentId: absence.studentId,
    action,
    date: absence.date,
    subject: absence.slot.subject,
    className: absence.slot.classe?.name ?? null,
    justified: absence.justified,
    codeMassar:
      (absence.student.codeMassar ?? '').trim() ||
      (absence.student.registrationNumber ?? '').trim(),
  })
}

/** Pour suppression : appeler avant deleteMany avec les données capturées. */
export async function enqueueMassarAbsenceRemoved(params: {
  absenceId: number
  studentId: number
  date: string
  subject: string
  className: string | null
  codeMassar: string
  justified: boolean | null
}): Promise<void> {
  await enqueueMassarAbsencePayload({
    absenceId: params.absenceId,
    studentId: params.studentId,
    action: 'DELETE',
    date: params.date,
    subject: params.subject,
    className: params.className,
    justified: params.justified,
    codeMassar: params.codeMassar,
  })
}

async function enqueueMassarAbsencePayload(params: {
  absenceId: number
  studentId: number
  action: 'CREATE' | 'DELETE'
  date: string
  subject: string
  className: string | null
  justified: boolean | null
  codeMassar: string
}): Promise<void> {
  const config = await getMassarConfig()
  const payload: MassarOutboundPayload = {
    type: 'ABSENCE',
    codeMassar: params.codeMassar,
    date: params.date,
    subject: params.subject,
    className: params.className,
    establishmentCode: config.establishmentCode,
    justified: params.justified,
    action: params.action,
  }

  await enqueueAndProcess({
    entityType: MASSAR_ENTITY.ABSENCE,
    entityId: params.absenceId,
    studentId: params.studentId,
    payload,
    codeMassar: params.codeMassar,
    config,
  })
}

export async function enqueueMassarGrade(params: {
  studentId: number
  gradeId: number
  moduleName: string
  semester: number
  gradeIndex: number
  value: number
}): Promise<void> {
  const student = await prisma.student.findUnique({
    where: { id: params.studentId },
    select: { id: true, codeMassar: true, registrationNumber: true },
  })
  if (!student) return

  const codeMassar =
    (student.codeMassar ?? '').trim() || (student.registrationNumber ?? '').trim()
  const config = await getMassarConfig()

  const payload: MassarOutboundPayload = {
    type: 'GRADE',
    codeMassar,
    moduleName: params.moduleName,
    semester: params.semester,
    gradeIndex: params.gradeIndex,
    value: params.value,
    establishmentCode: config.establishmentCode,
  }

  await enqueueAndProcess({
    entityType: MASSAR_ENTITY.GRADE,
    entityId: params.gradeId,
    studentId: params.studentId,
    payload,
    codeMassar,
    config,
  })
}

async function enqueueAndProcess(params: {
  entityType: MassarEntityType
  entityId: number
  studentId: number
  payload: MassarOutboundPayload
  codeMassar: string
  config: Awaited<ReturnType<typeof getMassarConfig>>
}): Promise<void> {
  const { entityType, entityId, studentId, payload, codeMassar, config } = params

  let status: MassarSyncStatus = MASSAR_SYNC_STATUS.PENDING
  let lastError: string | null = null
  let syncedAt: Date | null = null
  let attempts = 0

  if (!config.enabled) {
    status = MASSAR_SYNC_STATUS.SKIPPED
    lastError = 'Synchronisation MASSAR désactivée.'
  } else if (!codeMassar) {
    status = MASSAR_SYNC_STATUS.SKIPPED
    lastError = 'Code Massar manquant sur la fiche élève.'
  } else if (!config.apiBaseUrl) {
    status = MASSAR_SYNC_STATUS.PENDING
    lastError = 'En attente : configurez l’URL API MASSAR.'
  } else {
    attempts = 1
    const result = await pushToMassarApi(config, payload)
    if (result.ok === false) {
      status = MASSAR_SYNC_STATUS.FAILED
      lastError = result.error
    } else {
      status = MASSAR_SYNC_STATUS.SYNCED
      syncedAt = new Date()
    }
  }

  await prisma.massarSyncQueue.create({
    data: {
      entityType,
      entityId,
      studentId,
      payload: JSON.stringify(payload),
      status,
      attempts,
      lastError,
      syncedAt,
    },
  })

  if (status === MASSAR_SYNC_STATUS.FAILED) {
    logger.warn('[massar] sync failed', { entityType, entityId, lastError })
  }
}

/** Retente les entrées PENDING ou FAILED. */
export async function processMassarSyncQueue(limit = 50): Promise<{
  processed: number
  synced: number
  failed: number
  skipped: number
}> {
  const config = await getMassarConfig()
  const items = await prisma.massarSyncQueue.findMany({
    where: { status: { in: [MASSAR_SYNC_STATUS.PENDING, MASSAR_SYNC_STATUS.FAILED] } },
    orderBy: { createdAt: 'asc' },
    take: limit,
  })

  let synced = 0
  let failed = 0
  let skipped = 0

  for (const item of items) {
    let payload: MassarOutboundPayload
    try {
      payload = JSON.parse(item.payload) as MassarOutboundPayload
    } catch {
      await prisma.massarSyncQueue.update({
        where: { id: item.id },
        data: {
          status: MASSAR_SYNC_STATUS.FAILED,
          lastError: 'Payload JSON invalide',
          attempts: { increment: 1 },
        },
      })
      failed++
      continue
    }

    const codeMassar = (payload.codeMassar ?? '').trim()
    if (!config.enabled) {
      await prisma.massarSyncQueue.update({
        where: { id: item.id },
        data: {
          status: MASSAR_SYNC_STATUS.SKIPPED,
          lastError: 'Synchronisation désactivée',
          attempts: { increment: 1 },
        },
      })
      skipped++
      continue
    }
    if (!codeMassar) {
      await prisma.massarSyncQueue.update({
        where: { id: item.id },
        data: {
          status: MASSAR_SYNC_STATUS.SKIPPED,
          lastError: 'Code Massar manquant',
          attempts: { increment: 1 },
        },
      })
      skipped++
      continue
    }
    if (!config.apiBaseUrl) {
      skipped++
      continue
    }

    const result = await pushToMassarApi(config, payload)
    if (result.ok === false) {
      await prisma.massarSyncQueue.update({
        where: { id: item.id },
        data: {
          status: MASSAR_SYNC_STATUS.FAILED,
          lastError: result.error,
          attempts: { increment: 1 },
        },
      })
      failed++
    } else {
      await prisma.massarSyncQueue.update({
        where: { id: item.id },
        data: {
          status: MASSAR_SYNC_STATUS.SYNCED,
          syncedAt: new Date(),
          lastError: null,
          attempts: { increment: 1 },
        },
      })
      synced++
    }
  }

  return { processed: items.length, synced, failed, skipped }
}
