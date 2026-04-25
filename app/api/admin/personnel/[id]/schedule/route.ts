/**
 * Emploi du temps d'un professeur (créneaux où il est assigné)
 * GET: Liste des créneaux des classes où ce professeur intervient.
 * Les créneaux sont ajoutés depuis la page Classes ; ils apparaissent ici automatiquement.
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id: idParam } = await params
    const professorId = parseInt(idParam, 10)
    if (isNaN(professorId)) return errorResponse("ID invalide", 400)

    const admin = await prisma.admin.findUnique({
      where: { id: professorId },
      select: { role: true },
    })
    if (!admin) return errorResponse("Membre du personnel introuvable", 404)
    if (admin.role !== "PROFESSEUR") {
      return successResponse([])
    }

    const slots = await prisma.classScheduleSlot.findMany({
      where: { professorId },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
      include: {
        classe: {
          select: { id: true, name: true, annee: true },
        },
      },
    })

    return successResponse(slots)
  } catch (error) {
    logger.error("[admin/personnel/[id]/schedule] GET Error", { error })
    return errorResponse("Erreur lors de la récupération de l'emploi du temps", 500)
  }
}
