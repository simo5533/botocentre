import { type NextRequest } from "next/server"
import { z } from "zod"
import { requireAdmin } from "@/lib/admin-auth"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { SUBJECT_ENROLLMENT_STATUSES, SubjectRuleError, updateSubjectEnrollment } from "@/lib/subjects/enrollment"

const patchSchema = z.object({
  status: z.enum(SUBJECT_ENROLLMENT_STATUSES).optional(),
  classId: z.number().int().positive().nullable().optional(),
})

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin()
    const { id: raw } = await params
    const id = Number(raw)
    if (!Number.isInteger(id) || id <= 0) return errorResponse("Inscription introuvable.", 400)
    const parsed = patchSchema.safeParse(await req.json())
    if (!parsed.success) return errorResponse("Données invalides.", 400)
    const result = await updateSubjectEnrollment(id, parsed.data)
    return successResponse(result)
  } catch (error) {
    if (error instanceof SubjectRuleError) return errorResponse(error.message, 400)
    logger.error("[admin/subject-enrollments/id] PATCH", { error })
    return errorResponse("Erreur lors de la mise à jour de l'inscription", 500)
  }
}
