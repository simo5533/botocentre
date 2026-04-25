/**
 * Notifications du parent (ex. absence enregistrée)
 * GET: liste des notifications (non lues en premier)
 * PATCH: body { notificationIds?: number[], markAllRead?: boolean } → marquer comme lues
 */

import { type NextRequest } from "next/server"
import { requireParent } from "@/lib/parent-auth"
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
    const payload = await requireParent(req)
    const unreadOnly = req.nextUrl.searchParams.get("unreadOnly") === "true"
    const notifications = await prisma.parentNotification.findMany({
      where: {
        parentId: payload.parentId,
        ...(unreadOnly ? { readAt: null } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    })
    const unreadCount = await prisma.parentNotification.count({
      where: { parentId: payload.parentId, readAt: null },
    })
    return successResponse({ notifications, unreadCount })
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    if (/authentif|introuvable/i.test(msg)) {
      return errorResponse(msg, 401)
    }
    logger.error("[parent/notifications] GET Error", { error: e })
    return errorResponse("Erreur", 500)
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const payload = await requireParent(req)
    const body = await req.json().catch(() => ({}))
    const parsed = patchSchema.safeParse(body)
    if (!parsed.success) return errorResponse("Données invalides", 400)
    const { notificationIds, markAllRead } = parsed.data

    const where: { parentId: number; id?: { in: number[] }; readAt: null } = {
      parentId: payload.parentId,
      readAt: null,
    }
    if (markAllRead) {
      await prisma.parentNotification.updateMany({
        where: { parentId: payload.parentId },
        data: { readAt: new Date() },
      })
      return successResponse({ marked: true })
    }
    if (notificationIds?.length) {
      where.id = { in: notificationIds }
      await prisma.parentNotification.updateMany({
        where,
        data: { readAt: new Date() },
      })
    }
    return successResponse({ marked: true })
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    if (/authentif|introuvable/i.test(msg)) {
      return errorResponse(msg, 401)
    }
    logger.error("[parent/notifications] PATCH Error", { error: e })
    return errorResponse("Erreur", 500)
  }
}
