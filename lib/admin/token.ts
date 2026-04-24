/**
 * Admin Token Utilities
 * 
 * Admin-specific JWT token generation and verification
 */

import jwt from 'jsonwebtoken'
import { env } from '../env'

const JWT_SECRET = env.JWT_SECRET || (env.NODE_ENV === 'development' 
  ? 'default-secret-change-in-production-min-32-chars-dev-only' 
  : null)

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  if (env.NODE_ENV === 'production') {
    throw new Error('❌ JWT_SECRET must be set and at least 32 characters in production')
  }
  console.warn('⚠️  JWT_SECRET is too short or not set. Using default (INSECURE - DEV ONLY).')
}

export interface AdminTokenPayload {
  adminId: number
  email: string
  role: string
  iat?: number
  exp?: number
  type?: 'access' | 'refresh'
  userType: 'admin'
}

/**
 * Generate admin JWT token
 */
export function generateAdminToken(payload: {
  adminId: number
  email: string
  role: string
}): string {
  if (!JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured')
  }

  const tokenPayload: AdminTokenPayload = {
    ...payload,
    userType: 'admin',
    type: 'access',
  }

  return jwt.sign(
    tokenPayload,
    JWT_SECRET,
    { expiresIn: '7d' } // 7 days for admin sessions
  )
}

/**
 * Verify admin JWT token
 * Throws error on invalid token
 */
export function verifyAdminToken(token: string): AdminTokenPayload {
  if (!JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured')
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET) as AdminTokenPayload
    
    // Ensure it's an admin token
    if (payload.userType !== 'admin' || !payload.adminId) {
      throw new Error('Token is not an admin token')
    }

    return payload
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new Error('Token expiré')
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw new Error('Token invalide')
    }
    throw error instanceof Error ? error : new Error('Erreur de vérification du token')
  }
}

