// Refresh token endpoint - generates new access token from refresh token
// SECURITY: Uses HTTP-only cookies for token storage

import { type NextRequest } from "next/server"
import { getRefreshToken, verifyToken, generateToken, setAuthCookie, removeAuthCookie } from "@/lib/auth"
import { AuthenticationError } from "@/lib/errors"
import { successResponse, errorResponse } from "@/lib/api-response"
import { logger } from "@/lib/logger"

export async function POST(_req: NextRequest) {
  try {
    // Get refresh token from HTTP-only cookie
    const refreshToken = await getRefreshToken()
    
    if (!refreshToken) {
      throw new AuthenticationError('Refresh token manquant')
    }

    // Verify refresh token
    let payload
    try {
      payload = verifyToken(refreshToken)
      
      // Ensure it's a refresh token
      if (payload.type !== 'refresh') {
        throw new AuthenticationError('Token invalide - type incorrect')
      }
    } catch (error) {
      // Invalid or expired refresh token - clear cookies
      await removeAuthCookie()
      throw new AuthenticationError('Refresh token invalide ou expiré')
    }

    // Generate new access token
    const userId = payload.studentId || payload.adminId
    if (!userId) {
      throw new AuthenticationError('Token invalide - ID utilisateur manquant')
    }
    const newAccessToken = generateToken(userId, payload.email, 'access', '7d', payload.userType || 'student')
    
    // Set new access token in HTTP-only cookie
    await setAuthCookie(newAccessToken)
    
    // Note: Refresh token is not rotated here for simplicity
    // In production, consider rotating refresh tokens for better security
    
    logger.debug("[auth/refresh] Token refreshed", { studentId: payload.studentId })
    
    return successResponse({ 
      message: "Token rafraîchi avec succès",
      // Do not return tokens in response - they're in HTTP-only cookies
    })
  } catch (error) {
    if (error instanceof AuthenticationError) {
      return errorResponse(error.message, error.statusCode, error.code)
    }
    logger.error("[auth/refresh] ERROR", error)
    return errorResponse("Erreur serveur", 500)
  }
}

