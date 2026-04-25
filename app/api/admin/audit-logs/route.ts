/**
 * Admin Audit Logs API Route
 * 
 * GET: List audit logs with pagination, filtering, and search
 * 
 * RBAC: Admin only
 */

import { type NextRequest } from "next/server"
import { requireSuperAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { z } from "zod"

const listQuerySchema = z.object({
  page: z.string().optional().transform((val: string | undefined) => (val ? parseInt(val, 10) : 1)),
  pageSize: z.string().optional().transform((val: string | undefined) => (val ? parseInt(val, 10) : 20)),
  actorType: z.enum(['STUDENT', 'ADMIN']).optional(),
  actorId: z.string().optional().transform((val: string | undefined) => (val ? parseInt(val, 10) : undefined)),
  action: z.string().optional(),
  entityType: z.string().optional(),
  entityId: z.string().optional().transform((val: string | undefined) => (val ? parseInt(val, 10) : undefined)),
  status: z.enum(['SUCCESS', 'ERROR']).optional(),
  startDate: z.string().optional().transform((val: string | undefined) => (val ? new Date(val) : undefined)),
  endDate: z.string().optional().transform((val: string | undefined) => (val ? new Date(val) : undefined)),
  /** Filtre par semestre (1 ou 2) ; utilisé avec rentree pour calculer la plage de dates */
  semester: z.enum(['1', '2']).optional(),
  /** Date de rentrée scolaire (YYYY-MM-DD) ; utilisée avec semester pour délimiter S1/S2 */
  rentree: z.string().optional(),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).optional().default('desc'),
})

export async function GET(req: NextRequest) {
  try {
    await requireSuperAdmin()

    const { searchParams } = req.nextUrl
    const get = (key: string) => searchParams.get(key) ?? undefined
    const query = listQuerySchema.parse({
      page: get('page'),
      pageSize: get('pageSize'),
      actorType: get('actorType'),
      actorId: get('actorId'),
      action: get('action'),
      entityType: get('entityType'),
      entityId: get('entityId'),
      status: get('status'),
      startDate: get('startDate'),
      endDate: get('endDate'),
      semester: get('semester'),
      rentree: get('rentree'),
      sort: get('sort'),
      order: get('order'),
    })

    const page = Math.max(1, query.page)
    const pageSize = Math.min(100, Math.max(1, query.pageSize))
    const skip = (page - 1) * pageSize

    // Build where clause
    const where: any = {}
    if (query.actorType) {
      where.actorType = query.actorType
    }
    if (query.actorId) {
      where.actorId = query.actorId
    }
    if (query.action?.trim()) {
      where.action = { contains: query.action.trim() }
    }
    if (query.entityType) {
      where.entityType = query.entityType
    }
    if (query.entityId) {
      where.entityId = query.entityId
    }
    if (query.status) {
      where.status = query.status
    }
    // Plage par semestre (rentrée) : S1 = rentrée → 31/01, S2 = 01/02 → 31/08
    if (query.semester && query.rentree?.trim()) {
      const rentreeDate = new Date(query.rentree.trim())
      if (!Number.isNaN(rentreeDate.getTime())) {
        const year = rentreeDate.getFullYear()
        if (query.semester === '1') {
          where.createdAt = {
            gte: new Date(year, rentreeDate.getMonth(), rentreeDate.getDate()),
            lte: new Date(year + 1, 0, 31, 23, 59, 59, 999),
          }
        } else {
          where.createdAt = {
            gte: new Date(year + 1, 1, 1),
            lte: new Date(year + 1, 7, 31, 23, 59, 59, 999),
          }
        }
      }
    } else if (query.startDate || query.endDate) {
      where.createdAt = {}
      if (query.startDate) {
        where.createdAt.gte = query.startDate
      }
      if (query.endDate) {
        where.createdAt.lte = query.endDate
      }
    }

    // Build orderBy
    const orderBy: any = {}
    if (query.sort) {
      const allowedSorts = ['createdAt', 'action', 'actorType', 'status']
      if (allowedSorts.includes(query.sort)) {
        orderBy[query.sort] = query.order
      }
    } else {
      orderBy.createdAt = 'desc'
    }

    // Get total count and items
    const [total, items] = await Promise.all([
      (prisma as any).auditLog.count({ where }),
      (prisma as any).auditLog.findMany({
        where,
        orderBy,
        skip,
        take: pageSize,
        select: {
          id: true,
          actorType: true,
          actorId: true,
          action: true,
          entityType: true,
          entityId: true,
          details: true,
          ipAddress: true,
          userAgent: true,
          requestId: true,
          status: true,
          error: true,
          createdAt: true,
        },
      }),
    ])

    return successResponse({
      items,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    })
  } catch (error) {
    logger.error('[admin/audit-logs] GET Error', {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    return errorResponse('Erreur lors de la récupération des logs d\'audit', 500)
  }
}

