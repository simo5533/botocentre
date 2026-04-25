/**
 * Admin Session Management
 * 
 * Single source of truth for admin authentication and session handling
 * Server-side only - uses Next.js cookies() API
 */

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { verifyAdminToken as verifyToken } from './token'
import { prisma } from '../db'
import { logger } from '../logger'
import { ADMIN_AUTH_COOKIE } from './auth-constants'

export interface AdminSession {
  adminId: number
  email: string
  role: string
}

/**
 * Get admin token from cookies
 */
export async function getAdminTokenFromCookies(): Promise<string | null> {
  const cookieStore = await cookies()
  return cookieStore.get(ADMIN_AUTH_COOKIE)?.value || null
}

/**
 * Get admin session from cookies (non-throwing)
 * Returns null if not authenticated or invalid
 */
export async function getAdminSession(): Promise<AdminSession | null> {
  try {
    const token = await getAdminTokenFromCookies()
    
    if (!token) {
      return null
    }

    // Verify token
    const payload = verifyToken(token)

    // Verify admin exists and is active
    if (!prisma.admin || typeof (prisma as any).admin?.findUnique !== 'function') {
      logger.error('[admin/session] Prisma Admin model not available')
      return null
    }

    const admin = await prisma.admin.findUnique({
      where: { id: payload.adminId },
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
      },
    })

    if (!admin || !admin.isActive) {
      return null
    }

    return {
      adminId: admin.id,
      email: admin.email,
      role: String(admin.role ?? "").trim().toUpperCase(),
    }
  } catch (error) {
    logger.error('[admin/session] Error getting session', {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    return null
  }
}

/**
 * Require admin session (throws redirect if not authenticated)
 * Use this in Server Components and API routes
 */
export async function requireAdminSession(): Promise<AdminSession> {
  const session = await getAdminSession()
  
  if (!session) {
    redirect('/admin/login')
  }
  
  return session
}

/**
 * Set admin cookie (for login)
 */
export function setAdminCookie(token: string): {
  name: string
  value: string
  options: {
    httpOnly: boolean
    sameSite: 'lax'
    path: string
    secure: boolean
    maxAge: number
  }
} {
  return {
    name: ADMIN_AUTH_COOKIE,
    value: token,
    options: {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    },
  }
}

/**
 * Clear admin cookie (for logout)
 */
export function clearAdminCookie(): {
  name: string
  options: {
    httpOnly: boolean
    sameSite: 'lax'
    path: string
    secure: boolean
    maxAge: number
  }
} {
  return {
    name: ADMIN_AUTH_COOKIE,
    options: {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 0,
    },
  }
}
