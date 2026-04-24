/**
 * Admin Audit Logs API Route
 * 
 * GET: List audit logs with pagination, filtering, and search
 * 
 * RBAC: Admin only
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/lib/db"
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
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).optional().default('desc'),
})

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()

    const { searchParams } = req.nextUrl
    const query = listQuerySchema.parse({
      page: searchParams.get('page'),
      pageSize: searchParams.get('pageSize'),
      actorType: searchParams.get('actorType') as any,
      actorId: searchParams.get('actorId'),
      action: searchParams.get('action'),
      entityType: searchParams.get('entityType'),
      entityId: searchParams.get('entityId'),
      status: searchParams.get('status') as any,
      startDate: searchParams.get('startDate'),
      endDate: searchParams.get('endDate'),
      sort: searchParams.get('sort'),
      order: searchParams.get('order'),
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
    if (query.action) {
      where.action = { contains: query.action, mode: 'insensitive' }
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
    if (query.startDate || query.endDate) {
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

