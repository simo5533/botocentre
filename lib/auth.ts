/**
 * Authentication utilities using JWT
 * Provides token generation, verification, and cookie management
 */

import jwt from 'jsonwebtoken'
import { cookies } from 'next/headers'
import { env } from './env'
import { AuthenticationError } from './errors'

// Get JWT_SECRET from validated env, with secure fallback for development only
const JWT_SECRET: string | null =
  env.JWT_SECRET ||
  (env.NODE_ENV === 'development'
    ? 'default-secret-change-in-production-min-32-chars-dev-only'
    : null)

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  if (env.NODE_ENV === 'production') {
    throw new Error('❌ JWT_SECRET must be set and at least 32 characters in production')
  }
  console.warn('⚠️  JWT_SECRET is too short or not set. Using default (INSECURE - DEV ONLY).')
}

export interface JWTPayload {
  studentId?: number
  adminId?: number
  email: string
  iat?: number
  exp?: number
  type?: 'access' | 'refresh' // Token type for refresh token support
  userType?: 'student' | 'admin' // User type for admin/student distinction
}

/**
 * Generates a JWT token for a student
 * @param studentId - Student ID
 * @param email - Student email
 * @param type - Token type ('access' or 'refresh')
 * @param expiresIn - Token expiration (default: '7d' for access, '30d' for refresh)
 */
export function generateToken(
  userId: number,
  email: string,
  type: 'access' | 'refresh' = 'access',
  expiresIn?: string,
  userType: 'student' | 'admin' = 'student'
): string {
  if (!JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured')
  }

  const defaultExpiry = type === 'refresh' ? '30d' : '7d'
  const expiry = expiresIn || defaultExpiry

  const payload =
    userType === 'admin'
      ? { adminId: userId, email, type, userType }
      : { studentId: userId, email, type, userType }

  // Type assertion needed because JWT_SECRET is checked above
  // Using same pattern as lib/admin/token.ts
  return jwt.sign(payload, JWT_SECRET as string, { expiresIn: expiry } as any)
}

/**
 * Verifies and decodes a JWT token
 */
export function verifyToken(token: string): JWTPayload {
  if (!JWT_SECRET) {
    throw new AuthenticationError('Configuration JWT manquante')
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET) as JWTPayload
    return payload
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new AuthenticationError('Token expiré')
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw new AuthenticationError('Token invalide')
    }
    throw new AuthenticationError('Erreur de vérification du token')
  }
}

/**
 * Sets an HTTP-only cookie with the JWT token
 */
export async function setAuthCookie(token: string) {
  const cookieStore = await cookies()
  cookieStore.set('auth-token', token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: env.NODE_ENV === 'production' ? 'strict' : 'lax', // Strict in production for CSRF protection
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: '/',
  })
}

/**
 * Gets the JWT token from cookies
 */
export async function getAuthToken(): Promise<string | null> {
  const cookieStore = await cookies()
  return cookieStore.get('auth-token')?.value || null
}

/**
 * Sets a refresh token in HTTP-only cookie
 */
export async function setRefreshTokenCookie(token: string) {
  const cookieStore = await cookies()
  cookieStore.set('refresh-token', token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: env.NODE_ENV === 'production' ? 'strict' : 'lax',
    maxAge: 60 * 60 * 24 * 30, // 30 days
    path: '/',
  })
}

/**
 * Gets the refresh token from cookies
 */
export async function getRefreshToken(): Promise<string | null> {
  const cookieStore = await cookies()
  return cookieStore.get('refresh-token')?.value || null
}

/**
 * Removes the auth cookie (logout)
 */
export async function removeAuthCookie() {
  const cookieStore = await cookies()
  cookieStore.delete('auth-token')
  cookieStore.delete('refresh-token') // Also remove refresh token
}

/**
 * Gets the current authenticated student ID from the request
 * Throws AuthenticationError if not authenticated
 */
export async function getCurrentStudentId(): Promise<number> {
  const token = await getAuthToken()
  if (!token) {
    throw new AuthenticationError('Non authentifié')
  }

  const payload = verifyToken(token)
  if (!payload.studentId) {
    throw new AuthenticationError('Token invalide - ID étudiant manquant')
  }
  return payload.studentId
}

/**
 * Middleware helper to get authenticated student info
 */
export async function requireAuth(): Promise<JWTPayload> {
  const token = await getAuthToken()
  if (!token) {
    throw new AuthenticationError('Non authentifié')
  }

  return verifyToken(token)
}
