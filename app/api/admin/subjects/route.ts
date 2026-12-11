import { type NextRequest } from "next/server"
import { z } from "zod"
import { requireAdmin } from "@/lib/admin-auth"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { CatalogError, createSubject, listSubjectCatalog } from "@/lib/subjects/catalog"

const createSchema = z.object({
  name: z.string().trim().min(1).max(120),
})

export async function GET() {
  try {
    await requireAdmin()
    const catalog = await listSubjectCatalog()
    return successResponse(catalog)
  } catch (error) {
    logger.error("[admin/subjects] GET", { error })
    return errorResponse("Erreur lors du chargement des matières", 500)
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin()
    const parsed = createSchema.safeParse(await req.json())
    if (!parsed.success) return errorResponse("Le nom de la matière est requis.", 400)
    const subject = await createSubject(parsed.data.name)
    return successResponse(subject, 201)
  } catch (error) {
    if (error instanceof CatalogError) return errorResponse(error.message, 400)
    logger.error("[admin/subjects] POST", { error })
    return errorResponse("Erreur lors de la création de la matière", 500)
  }
}
