/**
 * Étudiant – Menu cantine de la semaine (lecture seule)
 * GET: ?weekStart=YYYY-MM-DD optionnel, défaut = semaine courante
 */

import { type NextRequest } from "next/server"
import { requireAuth } from "@/lib/auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { getWeekStart } from "@/lib/canteen-utils"

export async function GET(req: NextRequest) {
  try {
    await requireAuth()
    const weekParam = req.nextUrl.searchParams.get("weekStart")
    const d = weekParam ? new Date(weekParam) : new Date()
    if (isNaN(d.getTime())) return errorResponse("Date invalide", 400)
    const weekStart = getWeekStart(d)
    const menu = await prisma.weeklyMenu.findUnique({
      where: { weekStart },
    })
    return successResponse({
      weekStart: weekStart.toISOString().slice(0, 10),
      menu: menu ? (() => { try { return typeof menu.menu === "string" ? JSON.parse(menu.menu) : menu.menu } catch { return {} } })() : {},
    })
  } catch (e) {
    logger.error("[canteen/menu] GET Error", { error: e })
    return errorResponse("Erreur", 500)
  }
}
