/**
 * Mise à jour d'une absence (justifiée / non justifiée)
 * PATCH: body { justified: boolean }
 */

import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { z } from "zod"

const patchSchema = z.object({ justified: z.boolean() })

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id: idParam } = await params
    const id = parseInt(idParam, 10)
    if (isNaN(id)) return errorResponse("ID invalide", 400)

    const body = await req.json()
    const parsed = patchSchema.safeParse(body)
    if (!parsed.success) return errorResponse("justified (boolean) requis", 400)

    const absence = await prisma.classAbsence.update({
      where: { id },
      data: { justified: parsed.data.justified },
      include: {
        slot: { select: { subject: true, classe: { select: { name: true } } } },
        student: { select: { firstName: true, lastName: true } },
      },
    })
    return successResponse(absence)
  } catch (error) {
    logger.error("[admin/absences/[id]] PATCH Error", { error })
    return errorResponse("Erreur lors de la mise à jour", 500)
  }
}
