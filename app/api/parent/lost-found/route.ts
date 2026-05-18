import { type NextRequest } from 'next/server'
import { z } from 'zod'
import { requireParent } from '@/lib/parent-auth'
import { prisma } from '@/database/db'
import { successResponse, errorResponse } from '@/lib/api-response'
import { LOST_FOUND_KIND, LOST_FOUND_STATUS } from '@/lib/lost-found/constants'
import { parseOptionalLostFoundImage } from '@/lib/lost-found/parse-image'
import { notifyAllAdmins } from '@/lib/notifications/admin-notifications'

const reportLostSchema = z.object({
  studentId: z.number().int().positive(),
  title: z.string().min(1).max(200),
  description: z.string().min(1).max(4000),
  category: z.string().max(100).optional(),
  location: z.string().max(300).optional(),
  contactPhone: z.string().max(80).optional(),
  imageDataUrl: z.string().optional(),
})

export async function GET(req: NextRequest) {
  try {
    const parent = await requireParent(req)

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
        where: {
          kind: LOST_FOUND_KIND.LOST,
          OR: [
            { parentId: parent.parentId },
            { student: { parentId: parent.parentId } },
          ],
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
        select: {
          id: true,
          title: true,
          status: true,
          imageUrl: true,
          createdAt: true,
          student: { select: { id: true, firstName: true, lastName: true } },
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
    const parent = await requireParent(req)
    const json = await req.json().catch(() => ({}))
    const parsed = reportLostSchema.safeParse(json)
    if (!parsed.success) return errorResponse('Données invalides', 400)

    const imageParsed = parseOptionalLostFoundImage(json.imageDataUrl)
    if ('error' in imageParsed) return errorResponse(imageParsed.error, 400)

    const student = await prisma.student.findFirst({
      where: { id: parsed.data.studentId, parentId: parent.parentId },
      select: { id: true, firstName: true, lastName: true },
    })
    if (!student) return errorResponse('Élève introuvable', 403)

    const item = await prisma.lostFoundItem.create({
      data: {
        kind: LOST_FOUND_KIND.LOST,
        status: LOST_FOUND_STATUS.OPEN,
        title: parsed.data.title.trim(),
        description: parsed.data.description.trim(),
        category: parsed.data.category?.trim() || null,
        location: parsed.data.location?.trim() || null,
        parentId: parent.parentId,
        studentId: student.id,
        contactEmail: parent.email,
        contactPhone: parsed.data.contactPhone?.trim() || null,
        imageUrl: imageParsed.imageUrl,
      },
    })

    const childLabel = `${student.firstName} ${student.lastName}`.trim()
    await notifyAllAdmins({
      type: 'autre',
      title: 'Objet perdu signalé',
      message: `${childLabel} — ${item.title}`,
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
