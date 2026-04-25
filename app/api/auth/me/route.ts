import { prisma } from "@/database/db"
import type { Student } from "@/lib/types"
import { requireAuth } from "@/lib/auth"
import { NotFoundError, AuthenticationError } from "@/lib/errors"
import { successResponse, errorResponse } from "@/lib/api-response"
import { getCached, setCached } from "@/lib/redis"
import { getCurrentSchoolYear } from "@/lib/school-year"
import { logger } from "@/lib/logger"

/**
 * Get current authenticated user from JWT token in cookie
 * SECURITY: Only accepts JWT authentication via HTTP-only cookie
 */

export async function GET() {
  try {
    // Require JWT authentication (no fallback for security)
    const payload = await requireAuth()
    
    // Check cache first
    const cacheKey = `student:${payload.studentId}`
    const cached = await getCached<{ student: Student; currentSchoolYear: string }>(cacheKey)
    const currentSchoolYear = await getCurrentSchoolYear(prisma)

    if (cached) {
      return successResponse({ student: cached.student, currentSchoolYear })
    }

    // Fetch student from database
    const student = await prisma.student.findUnique({
      where: { id: payload.studentId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        filiere: true,
        annee: true,
        classId: true,
        classe: { select: { id: true, name: true } },
        // Password is excluded from select for security
      },
    })

    if (!student) {
      throw new NotFoundError('Étudiant')
    }

    const response = { student, currentSchoolYear }
    await setCached(cacheKey, response, 600)

    return successResponse(response)
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof AuthenticationError) {
      return errorResponse(error.message, error.statusCode, error.code)
    }
    logger.error("[auth/me] ERROR", error)
    return errorResponse("Erreur serveur", 500)
  }
}
