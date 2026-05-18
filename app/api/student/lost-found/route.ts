import { type NextRequest } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/database/db'
import { successResponse, errorResponse } from '@/lib/api-response'
import { LOST_FOUND_KIND, LOST_FOUND_STATUS } from '@/lib/lost-found/constants'
import { parseOptionalLostFoundImage } from '@/lib/lost-found/parse-image'
import { notifyAllAdmins } from '@/lib/notifications/admin-notifications'

const reportLostSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().min(1).max(4000),
  category: z.string().max(100).optional(),
  location: z.string().max(300).optional(),
  contactPhone: z.string().max(80).optional(),
  imageDataUrl: z.string().optional(),
})

export async function GET(_req: NextRequest) {
  try {
    const payload = await requireAuth()
    const studentId = payload.studentId
    if (!studentId) return errorResponse('Étudiant non authentifié', 401)

    const [foundItems, myReports] = await Promise.all([
      prisma.lostFoundItem.findMany({
        where: { kind: LOST_FOUND_KIND.FOUND, status: LOST_FOUND_STATUS.OPEN },
        orderBy: { createdAt: 'desc' },
        take: 100,
        select: {
          id: true,
          title: true,
          description: true,
          category: true,
          location: true,
          foundDate: true,
          imageUrl: true,
          createdAt: true,
        },
      }),
      prisma.lostFoundItem.findMany({
        where: { studentId, kind: LOST_FOUND_KIND.LOST },
        orderBy: { createdAt: 'desc' },
        take: 50,
        select: {
          id: true,
          title: true,
          status: true,
          imageUrl: true,
          createdAt: true,
        },
      }),
    ])

    return successResponse({ foundItems, myReports })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Non authentifié'
    return errorResponse(msg, 401)
  }
}

export async function POST(req: NextRequest) {
  try {
    const payload = await requireAuth()
    const studentId = payload.studentId
    if (!studentId) return errorResponse('Étudiant non authentifié', 401)

    const json = await req.json().catch(() => ({}))
    const parsed = reportLostSchema.safeParse(json)
    if (!parsed.success) return errorResponse('Données invalides', 400)

    const imageParsed = parseOptionalLostFoundImage(json.imageDataUrl)
    if ('error' in imageParsed) return errorResponse(imageParsed.error, 400)

    const student = await prisma.student.findUnique({
      where: { id: studentId },
      select: { id: true, firstName: true, lastName: true, email: true, parentId: true, phone: true },
    })
    if (!student) return errorResponse('Profil introuvable', 404)

    const item = await prisma.lostFoundItem.create({
      data: {
        kind: LOST_FOUND_KIND.LOST,
        status: LOST_FOUND_STATUS.OPEN,
        title: parsed.data.title.trim(),
        description: parsed.data.description.trim(),
        category: parsed.data.category?.trim() || null,
        location: parsed.data.location?.trim() || null,
        studentId: student.id,
        parentId: student.parentId,
        contactEmail: student.email,
        contactPhone: parsed.data.contactPhone?.trim() || student.phone?.trim() || null,
        contactName: `${student.firstName} ${student.lastName}`.trim(),
        imageUrl: imageParsed.imageUrl,
      },
    })

    const label = `${student.firstName} ${student.lastName}`.trim()
    await notifyAllAdmins({
      type: 'autre',
      title: 'Objet perdu signalé (élève)',
      message: `${label} — ${item.title}`,
      linkUrl: '/admin/objets-perdus',
      entityType: 'LostFoundItem',
      entityId: item.id,
    })

    return successResponse({ item })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Erreur'
    return errorResponse(msg, 500)
  }
}
