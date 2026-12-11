/**
 * Emploi du temps d'un élève : uniquement ses matières inscrites.
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { scheduleSlotsForStudent } from "@/lib/subjects/groups"

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin()
    const { id: idParam } = await params
    const id = parseInt(idParam, 10)
    if (Number.isNaN(id)) return errorResponse("ID invalide", 400, "INVALID_ID")

    const student = await prisma.student.findUnique({ where: { id }, select: { id: true } })
    if (!student) return errorResponse("Élève introuvable", 404)

    const personal = await scheduleSlotsForStudent(id)
    return successResponse(personal)
  } catch (error) {
    logger.error("[admin/students/schedule] GET", { error })
    return errorResponse("Erreur lors de la récupération de l'emploi du temps", 500)
  }
}
