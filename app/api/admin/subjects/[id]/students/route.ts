import { type NextRequest } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"
import { SubjectRuleError, listSubjectStudents } from "@/lib/subjects/enrollment"

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin()
    const { id: raw } = await params
    const id = Number(raw)
    if (!Number.isInteger(id) || id <= 0) return errorResponse("Matière introuvable.", 400)
    const schoolYear = req.nextUrl.searchParams.get("schoolYear") ?? undefined
    const enrollments = await listSubjectStudents(id, schoolYear)
    return successResponse({ enrollments })
  } catch (error) {
    if (error instanceof SubjectRuleError) return errorResponse(error.message, 400)
    logger.error("[admin/subjects/students] GET", { error })
    return errorResponse("Erreur lors du chargement des inscrits", 500)
  }
}
