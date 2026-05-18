import { type NextRequest } from 'next/server'
import { z } from 'zod'
import { requireAdmin } from '@/lib/admin-auth'
import { prisma } from '@/database/db'
import { successResponse, errorResponse } from '@/lib/api-response'
import { LOST_FOUND_KIND, LOST_FOUND_STATUS } from '@/lib/lost-found/constants'
import { parseOptionalLostFoundImage } from '@/lib/lost-found/parse-image'

const createSchema = z.object({
  kind: z.enum([LOST_FOUND_KIND.LOST, LOST_FOUND_KIND.FOUND]),
  title: z.string().min(1).max(200),
  description: z.string().max(4000).optional(),
  category: z.string().max(100).optional(),
  location: z.string().max(300).optional(),
  foundDate: z.string().optional(),
  studentId: z.number().int().positive().optional().nullable(),
  contactName: z.string().max(200).optional(),
  contactEmail: z.string().email().optional().or(z.literal('')),
  contactPhone: z.string().max(80).optional(),
  imageDataUrl: z.string().optional(),
})

const updateSchema = z.object({
  id: z.number().int().positive(),
  status: z.enum([LOST_FOUND_STATUS.OPEN, LOST_FOUND_STATUS.RETURNED, LOST_FOUND_STATUS.ARCHIVED]).optional(),
  adminNotes: z.string().max(4000).optional().nullable(),
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(4000).optional().nullable(),
  category: z.string().max(100).optional().nullable(),
  location: z.string().max(300).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()
    const kind = req.nextUrl.searchParams.get('kind')
    const status = req.nextUrl.searchParams.get('status')

    const where: { kind?: string; status?: string } = {}
    if (kind === LOST_FOUND_KIND.LOST || kind === LOST_FOUND_KIND.FOUND) where.kind = kind
    if (status === LOST_FOUND_STATUS.OPEN || status === LOST_FOUND_STATUS.RETURNED || status === LOST_FOUND_STATUS.ARCHIVED) {
      where.status = status
    }

    const items = await prisma.lostFoundItem.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: {
        student: { select: { id: true, firstName: true, lastName: true, email: true } },
        parent: { select: { id: true, email: true, firstName: true, lastName: true } },
        registeredByAdmin: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    })

    return successResponse({ items })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Erreur'
    return errorResponse(msg, 401)
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin()
    const body = await req.json()
    const action = body?.action as string

    if (action === 'create') {
      const parsed = createSchema.safeParse(body)
      if (!parsed.success) return errorResponse('Données invalides', 400)

      const imageParsed = parseOptionalLostFoundImage(body.imageDataUrl)
      if ('error' in imageParsed) return errorResponse(imageParsed.error, 400)

      let foundDate: Date | null = null
      if (parsed.data.foundDate?.trim()) {
        const d = new Date(parsed.data.foundDate)
        if (!Number.isNaN(d.getTime())) foundDate = d
      }

      const item = await prisma.lostFoundItem.create({
        data: {
          kind: parsed.data.kind,
          title: parsed.data.title.trim(),
          description: parsed.data.description?.trim() || null,
          category: parsed.data.category?.trim() || null,
          location: parsed.data.location?.trim() || null,
          foundDate,
          studentId: parsed.data.studentId ?? null,
          contactName: parsed.data.contactName?.trim() || null,
          contactEmail: parsed.data.contactEmail?.trim() || null,
          contactPhone: parsed.data.contactPhone?.trim() || null,
          imageUrl: imageParsed.imageUrl ?? null,
          registeredByAdminId: admin.adminId,
        },
      })
      return successResponse({ item })
    }

    if (action === 'update') {
      const parsed = updateSchema.safeParse(body)
      if (!parsed.success) return errorResponse('Données invalides', 400)

      const data: Record<string, unknown> = {}
      if (parsed.data.status) {
        data.status = parsed.data.status
        if (parsed.data.status === LOST_FOUND_STATUS.RETURNED) {
          data.returnedAt = new Date()
        }
      }
      if (parsed.data.adminNotes !== undefined) data.adminNotes = parsed.data.adminNotes
      if (parsed.data.title) data.title = parsed.data.title.trim()
      if (parsed.data.description !== undefined) data.description = parsed.data.description
      if (parsed.data.category !== undefined) data.category = parsed.data.category
      if (parsed.data.location !== undefined) data.location = parsed.data.location

      const item = await prisma.lostFoundItem.update({
        where: { id: parsed.data.id },
        data,
      })
      return successResponse({ item })
    }

    return errorResponse('Action inconnue', 400)
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Erreur'
    return errorResponse(msg, 500)
  }
}
