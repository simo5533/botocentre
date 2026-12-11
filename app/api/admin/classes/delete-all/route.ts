/**
 * Supprime toutes les classes (étudiants désaffectés, EDT / messages en cascade,
 * configs de notes par module pour ces classes supprimées en amont).
 * POST body: { confirm: "TOUTES_LES_CLASSES" }
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

const CONFIRM_PHRASE = "TOUTES_LES_CLASSES"

export async function POST(req: NextRequest) {
  try {
    await requireAdmin()
    const body = await req.json().catch(() => ({}))
    if (body?.confirm !== CONFIRM_PHRASE) {
      return errorResponse(`Confirmation invalide. Envoyez { "confirm": "${CONFIRM_PHRASE}" }.`, 400)
    }

    if (await prisma.studentSubjectEnrollment.count({ where: { classId: { not: null } } })) return errorResponse("Des groupes possèdent des inscriptions matières. La suppression globale est bloquée pour préserver le suivi du centre.", 409)
    const count = await prisma.classe.count()
    if (count === 0) {
      return successResponse({ deleted: 0, message: "Aucun groupe à supprimer." })
    }

    const deleted = await prisma.$transaction(async (tx) => {
      const classes = await tx.classe.findMany({ select: { id: true } })
      const ids = classes.map((c) => c.id)
      if (ids.length === 0) return 0

      await tx.moduleGradeConfig.deleteMany({ where: { classId: { in: ids } } })
      await tx.student.updateMany({
        where: { classId: { in: ids } },
        data: { classId: null },
      })
      const r = await tx.classe.deleteMany({})
      return r.count
    })

    logger.warn("[admin/classes/delete-all] All classes deleted", { deleted })

    return successResponse({
      deleted,
      message: `${deleted} groupe(s) supprimé(s). Les étudiants ne sont plus affectés à un groupe.`,
    })
  } catch (e) {
    logger.error("[admin/classes/delete-all] Error", { error: e })
    return errorResponse(e instanceof Error ? e.message : "Erreur lors de la suppression", 500)
  }
}
