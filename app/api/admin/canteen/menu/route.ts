/**
 * Admin – Menu hebdomadaire cantine
 * GET: liste des semaines (weekStart) et menu courant
 * POST: créer ou mettre à jour le menu d'une semaine (body: { weekStart: "YYYY-MM-DD", menu: { "1":"...", ... } })
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { getWeekStart } from "@/lib/canteen-utils"

export async function GET(req: NextRequest) {
  try {
    await requireAdmin()
    const weekParam = req.nextUrl.searchParams.get("weekStart")
    const menus = await prisma.weeklyMenu.findMany({
      orderBy: { weekStart: "desc" },
      take: 20,
    })
    let current = null
    if (weekParam) {
      const d = new Date(weekParam)
      if (!isNaN(d.getTime())) {
        current = await prisma.weeklyMenu.findUnique({
          where: { weekStart: getWeekStart(d) },
        })
      }
    } else {
      const thisWeek = getWeekStart(new Date())
      current = await prisma.weeklyMenu.findUnique({
        where: { weekStart: thisWeek },
      })
    }
    return successResponse({
      menus: menus.map((m) => ({ weekStart: m.weekStart.toISOString().slice(0, 10), menu: m.menu, id: m.id })),
      current: current ? { weekStart: current.weekStart.toISOString().slice(0, 10), menu: current.menu, id: current.id } : null,
    })
  } catch (e) {
    logger.error("[admin/canteen/menu] GET Error", { error: e })
    return errorResponse("Erreur lors de la récupération des menus", 500)
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin()
    const body = await req.json().catch(() => ({}))
    const weekStartStr = typeof body.weekStart === "string" ? body.weekStart.trim() : ""
    const menuObj = body.menu
    if (!weekStartStr) return errorResponse("weekStart requis (YYYY-MM-DD)", 400)
    const d = new Date(weekStartStr)
    if (isNaN(d.getTime())) return errorResponse("weekStart invalide", 400)
    const weekStart = getWeekStart(d)
    const menuJson = typeof menuObj === "object" && menuObj !== null
      ? JSON.stringify(menuObj)
      : typeof body.menu === "string"
        ? body.menu
        : "{}"
    await prisma.weeklyMenu.upsert({
      where: { weekStart },
      update: { menu: menuJson },
      create: { weekStart, menu: menuJson },
    })
    return successResponse({
      weekStart: weekStart.toISOString().slice(0, 10),
      message: "Menu enregistré",
    })
  } catch (e) {
    logger.error("[admin/canteen/menu] POST Error", { error: e })
    return errorResponse("Erreur lors de l'enregistrement du menu", 500)
  }
}
