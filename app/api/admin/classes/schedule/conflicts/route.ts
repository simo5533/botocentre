/**
 * Salles déjà utilisées à un créneau donné (même jour + créneau qui se chevauche).
 * GET: ?dayOfWeek=0&startTime=08:30&endTime=10:30
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

function timeOverlap(
  start1: string,
  end1: string,
  start2: string,
  end2: string
): boolean {
  return start1 < end2 && end1 > start2
}

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()
    const { searchParams } = req.nextUrl
    const dayOfWeek = searchParams.get("dayOfWeek")
    const startTime = searchParams.get("startTime")
    const endTime = searchParams.get("endTime")
    if (
      dayOfWeek == null ||
      startTime == null ||
      endTime == null ||
      dayOfWeek === "" ||
      startTime === "" ||
      endTime === ""
    ) {
      return successResponse({ rooms: [] })
    }
    const d = parseInt(dayOfWeek, 10)
    const st = startTime.trim()
    const et = endTime.trim()
    if (isNaN(d) || d < 0 || d > 5) return successResponse({ rooms: [] })

    const slots = await prisma.classScheduleSlot.findMany({
      where: { dayOfWeek: d, room: { not: null } },
      select: { room: true, startTime: true, endTime: true },
    })
    const rooms = slots
      .filter((s) => s.room && timeOverlap(st, et, s.startTime, s.endTime))
      .map((s) => s.room as string)
    const unique = [...new Set(rooms)]
    return successResponse({ rooms: unique })
  } catch (error) {
    logger.error("[admin/classes/schedule/conflicts] GET Error", { error })
    return errorResponse("Erreur lors de la récupération des conflits", 500)
  }
}
