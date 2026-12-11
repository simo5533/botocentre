/**
 * Route POST — délègue à lib/schedule-auto-generate.ts
 */
import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { autoGenerateClassSchedule, isAutoGenerateScheduleFailure } from "@/lib/schedule-auto-generate"

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const payload = await requireAdmin()
    const { id: idParam } = await params
    const classId = parseInt(idParam, 10)
    if (isNaN(classId)) return errorResponse("Identifiant de groupe invalide", 400)

    const result = await autoGenerateClassSchedule(classId, { adminId: payload.adminId })
    if (isAutoGenerateScheduleFailure(result)) {
      return errorResponse(result.error, result.status)
    }
    return successResponse({ created: result.created, slots: result.slots })
  } catch (e) {
    logger.error("[admin/classes/[id]/schedule/generate] POST Error", { error: e })
    return errorResponse("Erreur lors de la génération de l'emploi du temps", 500)
  }
}
