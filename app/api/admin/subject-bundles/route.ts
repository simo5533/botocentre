import { type NextRequest } from "next/server"
import { z } from "zod"
import { requireAdmin } from "@/lib/admin-auth"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { CatalogError, createSubjectBundle } from "@/lib/subjects/catalog"
import { getCurrentSchoolYear } from "@/lib/school-year"
import { prisma } from "@/database/db"

const bodySchema = z.object({
  name: z.string().trim().min(1).max(120),
  discountPercent: z.number().int().min(0).max(100),
  subjectIds: z.array(z.number().int().positive()).min(1),
  schoolYear: z.string().regex(/^\d{4}-\d{4}$/).optional(),
})

export async function POST(req: NextRequest) {
  try {
    await requireAdmin()
    const parsed = bodySchema.safeParse(await req.json())
    if (!parsed.success) return errorResponse(parsed.error.errors[0]?.message ?? "Données invalides.", 400)
    const schoolYear = parsed.data.schoolYear ?? (await getCurrentSchoolYear(prisma))
    if (!parsed.data.name || parsed.data.discountPercent == null || !parsed.data.subjectIds) {
      return errorResponse("Données invalides.", 400)
    }
    const bundle = await createSubjectBundle({
      name: parsed.data.name,
      discountPercent: parsed.data.discountPercent,
      subjectIds: parsed.data.subjectIds,
      schoolYear,
    })
    return successResponse(bundle, 201)
  } catch (error) {
    if (error instanceof CatalogError) return errorResponse(error.message, 400)
    logger.error("[admin/subject-bundles] POST", { error })
    return errorResponse("Erreur lors de la création de l'offre", 500)
  }
}
