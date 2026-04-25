/**
 * Notifications étudiant (bulletin, emploi du temps, absence, etc.)
 * GET: liste + unreadCount
 * PATCH: marquer comme lues
 */

import { type NextRequest } from "next/server"
import { requireAuth } from "@/lib/auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { z } from "zod"

const patchSchema = z.object({
  notificationIds: z.array(z.number().int().positive()).optional(),
  markAllRead: z.boolean().optional(),
})

export async function GET(req: NextRequest) {
  try {
    const payload = await requireAuth()
    const studentId = payload.studentId
    if (!studentId) return errorResponse("Non authentifié", 401)
    const unreadOnly = req.nextUrl.searchParams.get("unreadOnly") === "true"
    const take = Math.min(Number(req.nextUrl.searchParams.get("take")) || 50, 100)
    const notifications = await prisma.studentNotification.findMany({
      where: {
        studentId,
        ...(unreadOnly ? { readAt: null } : {}),
      },
      orderBy: { createdAt: "desc" },
      take,
    })
    const unreadCount = await prisma.studentNotification.count({
      where: { studentId, readAt: null },
    })
    return successResponse({
      notifications: notifications.map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        message: n.message,
        linkUrl: n.linkUrl,
        readAt: n.readAt,
        createdAt: n.createdAt,
      })),
      unreadCount,
    })
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    if (/authentif|Non authentifié|Token/i.test(msg)) {
      return errorResponse(msg, 401)
    }
    logger.error("[student/notifications] GET Error", { error: e })
    return errorResponse("Erreur", 500)
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const payload = await requireAuth()
    const studentId = payload.studentId
    if (!studentId) return errorResponse("Non authentifié", 401)
    const body = await req.json().catch(() => ({}))
    const parsed = patchSchema.safeParse(body)
    if (!parsed.success) return errorResponse("Données invalides", 400)
    const { notificationIds, markAllRead } = parsed.data
    if (markAllRead) {
      await prisma.studentNotification.updateMany({
        where: { studentId },
        data: { readAt: new Date() },
      })
      return successResponse({ marked: true })
    }
    if (notificationIds?.length) {
      await prisma.studentNotification.updateMany({
        where: { studentId, id: { in: notificationIds } },
        data: { readAt: new Date() },
      })
    }
    return successResponse({ marked: true })
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    if (/authentif|Non authentifié|Token/i.test(msg)) {
      return errorResponse(msg, 401)
    }
    logger.error("[student/notifications] PATCH Error", { error: e })
    return errorResponse("Erreur", 500)
  }
}
