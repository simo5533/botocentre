/**
 * Notifications du personnel admin (absences, bulletins, emploi du temps, etc.)
 * GET: liste des notifications (non lues en premier) + unreadCount
 * PATCH: body { notificationIds?: number[], markAllRead?: boolean } → marquer comme lues
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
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
    const payload = await requireAdmin()
    const unreadOnly = req.nextUrl.searchParams.get("unreadOnly") === "true"
    const take = Math.min(Number(req.nextUrl.searchParams.get("take")) || 50, 100)
    const notifications = await prisma.adminNotification.findMany({
      where: {
        adminId: payload.adminId,
        ...(unreadOnly ? { readAt: null } : {}),
      },
      orderBy: { createdAt: "desc" },
      take,
    })
    const unreadCount = await prisma.adminNotification.count({
      where: { adminId: payload.adminId, readAt: null },
    })
    return successResponse({
      notifications: notifications.map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        message: n.message,
        linkUrl: n.linkUrl,
        entityType: n.entityType,
        entityId: n.entityId,
        readAt: n.readAt,
        createdAt: n.createdAt,
      })),
      unreadCount,
    })
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    if (/authentif|non trouvé|désactivé/i.test(msg)) {
      return errorResponse(msg, 401)
    }
    logger.error("[admin/notifications] GET Error", { error: e })
    return errorResponse("Erreur", 500)
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const payload = await requireAdmin()
    const body = await req.json().catch(() => ({}))
    const parsed = patchSchema.safeParse(body)
    if (!parsed.success) return errorResponse("Données invalides", 400)
    const { notificationIds, markAllRead } = parsed.data

    if (markAllRead) {
      await prisma.adminNotification.updateMany({
        where: { adminId: payload.adminId },
        data: { readAt: new Date() },
      })
      return successResponse({ marked: true })
    }
    if (notificationIds?.length) {
      await prisma.adminNotification.updateMany({
        where: { adminId: payload.adminId, id: { in: notificationIds } },
        data: { readAt: new Date() },
      })
    }
    return successResponse({ marked: true })
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    if (/authentif|non trouvé|désactivé/i.test(msg)) {
      return errorResponse(msg, 401)
    }
    logger.error("[admin/notifications] PATCH Error", { error: e })
    return errorResponse("Erreur", 500)
  }
}
