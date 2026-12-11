import { type NextRequest } from "next/server"
import { z } from "zod"
import { requireAdmin } from "@/lib/admin-auth"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { CatalogError, replaceSubjectOffers } from "@/lib/subjects/catalog"

const bodySchema = z.object({
  offers: z.array(
    z.object({
      annee: z.string().trim().min(1).max(160),
      filiere: z.string().trim().max(80).optional(),
    }),
  ),
})

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin()
    const { id: raw } = await params
    const id = Number(raw)
    if (!Number.isInteger(id) || id <= 0) return errorResponse("Matière introuvable.", 400)
    const parsed = bodySchema.safeParse(await req.json())
    if (!parsed.success) return errorResponse("Années invalides.", 400)
    await replaceSubjectOffers(
      id,
      parsed.data.offers.flatMap((offer) => (offer.annee ? [{ annee: offer.annee, filiere: offer.filiere }] : [])),
    )
    return successResponse({ id })
  } catch (error) {
    if (error instanceof CatalogError) return errorResponse(error.message, 400)
    logger.error("[admin/subjects/offers] PUT", { error })
    return errorResponse("Erreur lors de l'enregistrement des niveaux", 500)
  }
}
