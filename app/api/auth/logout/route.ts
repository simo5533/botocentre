import { type NextRequest } from "next/server"
import { removeAuthCookie, requireAuth } from "@/lib/auth"
import { successResponse } from "@/lib/api-response"
import { logAuthEvent } from "@/lib/audit"
import { withErrorHandling, logRequest } from "@/lib/api/api-middleware"
import { logger } from "@/lib/logger"

// Logout endpoint - clears HTTP-only cookie and session

async function logoutHandler(req: NextRequest) {
  logRequest(req, "/api/auth/logout")

  // Get authenticated student for audit logging
  // Note: We allow logout even if auth fails (graceful degradation)
  let studentId: number | undefined
  try {
    const payload = await requireAuth()
    studentId = payload.studentId
  } catch (error) {
    // If auth fails, still try to clear cookie (user might have stale session)
    logger.warn("Logout attempted without valid auth", { error })
  }

  // Get IP address and user agent for audit logging
  const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined
  const userAgent = req.headers.get('user-agent') || undefined

  // Log logout event if we have a student ID
  if (studentId) {
    await logAuthEvent('STUDENT', studentId, 'LOGOUT', ipAddress, userAgent)
  }

  // Clear HTTP-only cookie (always attempt, even if auth failed)
  await removeAuthCookie()
  
  return successResponse({ message: "Déconnexion réussie" })
}

export const POST = withErrorHandling(logoutHandler, "/api/auth/logout")
