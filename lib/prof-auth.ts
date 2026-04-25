/**
 * Professor authentication (Admin with role PROFESSEUR)
 * Uses a separate cookie so professors cannot access the admin panel.
 */

import { cookies } from 'next/headers'
import type { NextRequest } from 'next/server'
import { verifyAdminToken } from './admin/token'
import { prisma } from './db'
import { logger } from './logger'
import { PROF_AUTH_COOKIE } from './prof/auth-constants'

export interface ProfessorPayload {
  adminId: number
  email: string
  role: string
}

export async function requireProfessor(_req?: NextRequest): Promise<ProfessorPayload> {
  const cookieStore = await cookies()
  const token = cookieStore.get(PROF_AUTH_COOKIE)?.value
  if (!token) throw new Error('Authentification professeur requise')

  const payload = verifyAdminToken(token)
  const admin = await prisma.admin.findUnique({
    where: { id: payload.adminId },
    select: { id: true, email: true, role: true, isActive: true },
  })
  if (!admin || !admin.isActive || admin.role !== 'PROFESSEUR') {
    logger.warn('[prof-auth] Invalid or non-professor account', { adminId: payload.adminId })
    throw new Error('Accès réservé aux professeurs')
  }
  return { adminId: admin.id, email: admin.email, role: admin.role }
}

export function setProfCookie(token: string) {
  return {
    name: PROF_AUTH_COOKIE,
    value: token,
    options: {
      httpOnly: true,
      sameSite: 'lax' as const,
      path: '/',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    },
  }
}

export function clearProfCookie() {
  return {
    name: PROF_AUTH_COOKIE,
    options: {
      httpOnly: true,
      sameSite: 'lax' as const,
      path: '/',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 0,
    },
  }
}
