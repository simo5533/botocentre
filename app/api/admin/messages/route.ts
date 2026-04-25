/**
 * Admin Messages API Route
 * 
 * GET: List chat messages with pagination, filtering
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { z } from "zod"

const listQuerySchema = z.object({
  page: z.string().optional().transform((val: string | undefined) => (val ? parseInt(val, 10) : 1)),
  pageSize: z.string().optional().transform((val: string | undefined) => (val ? parseInt(val, 10) : 20)),
  studentId: z.string().optional().transform((val: string | undefined) => (val ? parseInt(val, 10) : undefined)),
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
      studentId: get('studentId'),
      sort: get('sort'),
      order: get('order'),
    })

    const page = Math.max(1, query.page)
    const pageSize = Math.min(100, Math.max(1, query.pageSize))
    const skip = (page - 1) * pageSize

    // Build where clause
    const where: any = {}
    if (query.studentId) {
      where.studentId = query.studentId
    }

    // Build orderBy
    const orderBy: any = {}
    if (query.sort) {
      const allowedSorts = ['createdAt', 'studentId']
      if (allowedSorts.includes(query.sort)) {
        orderBy[query.sort] = query.order
      }
    } else {
      orderBy.createdAt = 'desc'
    }

    // Get total count and items
    const [total, items] = await Promise.all([
      prisma.chatMessage.count({ where }),
      prisma.chatMessage.findMany({
        where,
        orderBy,
        skip,
        take: pageSize,
        select: {
          id: true,
          sender: true,
          text: true,
          createdAt: true,
          student: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
      }),
    ])

    // Group messages by student for conversation view
    const conversations = items.reduce((acc, message) => {
      const studentId = message.student.id
      if (!acc[studentId]) {
        acc[studentId] = {
          student: message.student,
          messages: [],
          lastMessageAt: message.createdAt,
        }
      }
      acc[studentId].messages.push({
        id: message.id,
        sender: message.sender,
        text: message.text,
        createdAt: message.createdAt,
      })
      if (message.createdAt > acc[studentId].lastMessageAt) {
        acc[studentId].lastMessageAt = message.createdAt
      }
      return acc
    }, {} as Record<number, any>)

    return successResponse({
      items: Object.values(conversations),
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    })
  } catch (error) {
    logger.error('[admin/messages] GET Error', {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    return errorResponse('Erreur lors de la récupération des messages', 500)
  }
}
