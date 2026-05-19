import { type NextRequest } from 'next/server'
import { z } from 'zod'
import { requireAdmin } from '@/lib/admin-auth'
import { prisma } from '@/database/db'
import { successResponse, errorResponse } from '@/lib/api-response'
import { getMassarConfig, setMassarConfig } from '@/lib/massar/config'
import { MASSAR_SYNC_STATUS } from '@/lib/massar/constants'
import { processMassarSyncQueue } from '@/lib/massar/queue'

const configSchema = z.object({
  enabled: z.boolean(),
  portalUrl: z.string().max(500),
  apiBaseUrl: z.string().max(500).nullable(),
  establishmentCode: z.string().max(120).nullable(),
})

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()
    const view = req.nextUrl.searchParams.get('view')

    if (view === 'students-mapping') {
      const q = req.nextUrl.searchParams.get('q')?.trim()
      const students = await prisma.student.findMany({
        where: q
          ? {
              OR: [
                { firstName: { contains: q } },
                { lastName: { contains: q } },
                { email: { contains: q } },
                { codeMassar: { contains: q } },
              ],
            }
          : {},
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
        take: 100,
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          codeMassar: true,
          registrationNumber: true,
        },
      })
      return successResponse({ students })
    }

    const config = await getMassarConfig()
    const [pending, failed, synced, skipped, recent] = await Promise.all([
      prisma.massarSyncQueue.count({ where: { status: MASSAR_SYNC_STATUS.PENDING } }),
      prisma.massarSyncQueue.count({ where: { status: MASSAR_SYNC_STATUS.FAILED } }),
      prisma.massarSyncQueue.count({ where: { status: MASSAR_SYNC_STATUS.SYNCED } }),
      prisma.massarSyncQueue.count({ where: { status: MASSAR_SYNC_STATUS.SKIPPED } }),
      prisma.massarSyncQueue.findMany({
        orderBy: { createdAt: 'desc' },
        take: 60,
        include: {
          student: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              codeMassar: true,
              registrationNumber: true,
            },
          },
        },
      }),
    ])

    const withoutCode = await prisma.student.count({
      where: {
        AND: [
          { OR: [{ codeMassar: null }, { codeMassar: '' }] },
          { OR: [{ registrationNumber: null }, { registrationNumber: '' }] },
        ],
      },
    })

    return successResponse({
      config,
      stats: { pending, failed, synced, skipped, studentsWithoutCode: withoutCode },
      queue: recent.map((r) => ({
        id: r.id,
        entityType: r.entityType,
        entityId: r.entityId,
        status: r.status,
        attempts: r.attempts,
        lastError: r.lastError,
        syncedAt: r.syncedAt?.toISOString() ?? null,
        createdAt: r.createdAt.toISOString(),
        student: r.student,
        payload: (() => {
          try {
            return JSON.parse(r.payload) as Record<string, unknown>
          } catch {
            return null
          }
        })(),
      })),
    })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Erreur'
    return errorResponse(msg, 401)
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin()
    const body = await req.json()
    const action = body?.action as string

    if (action === 'saveConfig') {
      const parsed = configSchema.safeParse(body.config)
      if (!parsed.success) return errorResponse('Configuration invalide', 400)
      await setMassarConfig({
        enabled: parsed.data.enabled,
        portalUrl: parsed.data.portalUrl || 'https://massar.men.gov.ma/',
        apiBaseUrl: parsed.data.apiBaseUrl,
        establishmentCode: parsed.data.establishmentCode,
      })
      return successResponse({ ok: true })
    }

    if (action === 'syncNow') {
      const limit = Math.min(Number(body.limit) || 50, 200)
      const result = await processMassarSyncQueue(limit)
      return successResponse(result)
    }

    if (action === 'updateStudentCode') {
      const studentId = Number(body.studentId)
      const codeMassar =
        typeof body.codeMassar === 'string' ? body.codeMassar.trim().slice(0, 50) : ''
      if (!Number.isFinite(studentId)) return errorResponse('Élève invalide', 400)
      await prisma.student.update({
        where: { id: studentId },
        data: { codeMassar: codeMassar || null },
      })
      return successResponse({ ok: true })
    }

    return errorResponse('Action inconnue', 400)
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Erreur'
    return errorResponse(msg, 500)
  }
}
