import { type NextRequest } from "next/server"
import { z } from "zod"
import { requireAdmin } from "@/lib/admin-auth"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { CatalogError, updateSubject } from "@/lib/subjects/catalog"

const patchSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  active: z.boolean().optional(),
  archived: z.boolean().optional(),
})

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin()
    const { id: raw } = await params
    const id = Number(raw)
    if (!Number.isInteger(id) || id <= 0) return errorResponse("Matière introuvable.", 400)
    const parsed = patchSchema.safeParse(await req.json())
    if (!parsed.success) return errorResponse("Données invalides.", 400)
    await updateSubject(id, parsed.data)
    return successResponse({ id })
  } catch (error) {
    if (error instanceof CatalogError) return errorResponse(error.message, 400)
    logger.error("[admin/subjects/id] PATCH", { error })
    return errorResponse("Erreur lors de la mise à jour de la matière", 500)
  }
}
