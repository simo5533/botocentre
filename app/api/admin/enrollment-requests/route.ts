import { type NextRequest } from 'next/server'
import { requireAdmin } from '@/lib/admin-auth'
import { prisma } from '@/database/db'
import { successResponse, errorResponse } from '@/lib/api-response'
import { ENROLLMENT_STATUS } from '@/lib/enrollment/constants'

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()
    const status = req.nextUrl.searchParams.get('status')
    const registrationType = req.nextUrl.searchParams.get('registrationType')

    const where: { status?: string; registrationType?: string } = {}
    if (
      status === ENROLLMENT_STATUS.PENDING ||
      status === ENROLLMENT_STATUS.APPROVED ||
      status === ENROLLMENT_STATUS.REJECTED
    ) {
      where.status = status
    }
    if (registrationType === 'school' || registrationType === 'application') {
      where.registrationType = registrationType
    }

    const [items, counts] = await Promise.all([
      prisma.studentEnrollmentRequest.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: 100,
        include: {
          reviewedByAdmin: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
        },
      }),
      prisma.studentEnrollmentRequest.groupBy({
        by: ['status'],
        where:
          registrationType === 'school' || registrationType === 'application'
            ? { registrationType }
            : undefined,
        _count: { id: true },
      }),
    ])

    const countMap: Record<string, number> = {
      PENDING: 0,
      APPROVED: 0,
      REJECTED: 0,
    }
    for (const c of counts) {
      countMap[c.status] = c._count.id
    }

    return successResponse({
      items: items.map((r) => ({
        ...r,
        dateOfBirth: r.dateOfBirth?.toISOString().slice(0, 10) ?? null,
        reviewedAt: r.reviewedAt?.toISOString() ?? null,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
      })),
      counts: countMap,
    })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Erreur'
    return errorResponse(msg, 401)
  }
}
