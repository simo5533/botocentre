import { prisma } from "@/lib/db"
import type { Student } from "@/lib/types"
import { requireAuth } from "@/lib/auth"
import { NotFoundError, AuthenticationError } from "@/lib/errors"
import { successResponse, errorResponse } from "@/lib/api-response"
import { getCached, setCached } from "@/lib/redis"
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
    const cached = await getCached<{ student: Student }>(cacheKey)
    
    if (cached) {
      return successResponse(cached)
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
        // Password is excluded from select for security
      },
    })

    if (!student) {
      throw new NotFoundError('Étudiant')
    }

    const response = { student }
    
    // Cache for 10 minutes (student data rarely changes)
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
