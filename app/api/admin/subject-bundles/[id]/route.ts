import { type NextRequest } from "next/server"
import { z } from "zod"
import { requireAdmin } from "@/lib/admin-auth"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { CatalogError, updateSubjectBundle } from "@/lib/subjects/catalog"

const patchSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  active: z.boolean().optional(),
  discountPercent: z.number().int().min(0).max(100).optional(),
  subjectIds: z.array(z.number().int().positive()).optional(),
})

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin()
    const { id: raw } = await params
    const id = Number(raw)
    if (!Number.isInteger(id) || id <= 0) return errorResponse("Offre introuvable.", 400)
    const parsed = patchSchema.safeParse(await req.json())
    if (!parsed.success) return errorResponse("Données invalides.", 400)
    await updateSubjectBundle(id, parsed.data)
    return successResponse({ id })
  } catch (error) {
    if (error instanceof CatalogError) return errorResponse(error.message, 400)
    logger.error("[admin/subject-bundles/id] PATCH", { error })
    return errorResponse("Erreur lors de la mise à jour de l'offre", 500)
  }
}
