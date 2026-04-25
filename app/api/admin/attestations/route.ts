/**
 * Admin Attestations API Route
 * 
 * GET: List attestations with pagination, filtering
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { z } from "zod"

const listQuerySchema = z.object({
  page: z.string().optional().transform((val: string | undefined) => (val ? parseInt(val, 10) : 1)),
  pageSize: z.string().optional().transform((val: string | undefined) => (val ? parseInt(val, 10) : 10)),
  status: z.enum(['EN_COURS', 'TERMINEE', 'ANNULEE']).optional(),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).optional().default('desc'),
})

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()

    const { searchParams } = req.nextUrl
    const get = (key: string) => searchParams.get(key) ?? undefined
    const query = listQuerySchema.parse({
      page: get('page'),
      pageSize: get('pageSize'),
      status: get('status'),
      sort: get('sort'),
      order: get('order'),
    })

    const page = Math.max(1, query.page)
    const pageSize = Math.min(100, Math.max(1, query.pageSize))
    const skip = (page - 1) * pageSize

    // Build where clause
    const where: any = {}
    if (query.status) {
      where.status = query.status
    }

    // Build orderBy
    const orderBy: any = {}
    if (query.sort) {
      const allowedSorts = ['createdAt', 'updatedAt', 'status']
      if (allowedSorts.includes(query.sort)) {
        orderBy[query.sort] = query.order
      }
    } else {
      orderBy.createdAt = 'desc'
    }

    // Get total count, items, and counts by status (for stats)
    const [total, items, statusCounts] = await Promise.all([
      prisma.attestationRequest.count({ where }),
      prisma.attestationRequest.findMany({
        where,
        orderBy,
        skip,
        take: pageSize,
        select: {
          id: true,
          status: true,
          downloadUrl: true,
          createdAt: true,
          updatedAt: true,
          student: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              filiere: true,
              annee: true,
            },
          },
        },
      }),
      prisma.attestationRequest.groupBy({
        by: ['status'],
        _count: { status: true },
      }),
    ])

    const counts = { EN_COURS: 0, TERMINEE: 0, ANNULEE: 0 }
    for (const row of statusCounts) {
      if (row.status in counts) {
        counts[row.status as keyof typeof counts] = row._count.status
      }
    }

    return successResponse({
      items,
      counts,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    })
  } catch (error) {
    logger.error('[admin/attestations] GET Error', {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    return errorResponse('Erreur lors de la récupération des attestations', 500)
  }
}
