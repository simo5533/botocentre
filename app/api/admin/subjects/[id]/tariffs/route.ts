import { type NextRequest } from "next/server"
import { z } from "zod"
import { requireAdmin } from "@/lib/admin-auth"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { CatalogError, replaceSubjectTariffs } from "@/lib/subjects/catalog"

const bodySchema = z.object({
  tariffs: z.array(
    z.object({
      annee: z.string().trim().min(1).max(160),
      filiere: z.string().trim().max(80).optional(),
      schoolYear: z.string().regex(/^\d{4}-\d{4}$/),
      amount: z.number().finite().min(0).max(999_999.99),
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
    if (!parsed.success) return errorResponse("Tarifs invalides.", 400)
    await replaceSubjectTariffs(
      id,
      parsed.data.tariffs.flatMap((tariff) =>
        tariff.annee && tariff.schoolYear && tariff.amount != null
          ? [{ annee: tariff.annee, filiere: tariff.filiere, schoolYear: tariff.schoolYear, amount: tariff.amount }]
          : [],
      ),
    )
    return successResponse({ id })
  } catch (error) {
    if (error instanceof CatalogError) return errorResponse(error.message, 400)
    logger.error("[admin/subjects/tariffs] PUT", { error })
    return errorResponse("Erreur lors de l'enregistrement des tarifs", 500)
  }
}
