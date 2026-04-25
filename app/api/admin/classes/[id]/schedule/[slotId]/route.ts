/**
 * Suppression d'un créneau emploi du temps
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; slotId: string }> }
) {
  try {
    await requireAdmin()
    const { id: idParam, slotId: slotIdParam } = await params
    const classId = parseInt(idParam, 10)
    const slotId = parseInt(slotIdParam, 10)
    if (isNaN(classId) || isNaN(slotId)) return errorResponse("ID invalide", 400)

    const slot = await prisma.classScheduleSlot.findFirst({
      where: { id: slotId, classId },
    })
    if (!slot) return errorResponse("Créneau introuvable", 404)

    await prisma.classScheduleSlot.delete({ where: { id: slotId } })
    return successResponse({ deleted: true })
  } catch (error) {
    logger.error("[admin/classes/[id]/schedule/[slotId]] DELETE Error", { error })
    return errorResponse("Erreur lors de la suppression du créneau", 500)
  }
}
