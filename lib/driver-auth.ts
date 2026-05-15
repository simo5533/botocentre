import { cookies } from 'next/headers'
import type { NextRequest } from 'next/server'
import { verifyAdminToken } from './admin/token'
import { prisma } from '@/database/db'
import { DRIVER_AUTH_COOKIE } from './driver/auth-constants'

export interface DriverPayload {
  adminId: number
  email: string
  role: string
}

export async function requireDriver(_req?: NextRequest): Promise<DriverPayload> {
  const cookieStore = await cookies()
  const token = cookieStore.get(DRIVER_AUTH_COOKIE)?.value
  if (!token) throw new Error('Authentification chauffeur requise')

  const payload = verifyAdminToken(token)
  const admin = await prisma.admin.findUnique({
    where: { id: payload.adminId },
    select: { id: true, email: true, role: true, isActive: true },
  })
  if (!admin || !admin.isActive || admin.role !== 'DRIVER') {
    throw new Error('Accès réservé aux chauffeurs')
  }
  return { adminId: admin.id, email: admin.email, role: admin.role }
}

export function setDriverCookie(token: string) {
  return {
    name: DRIVER_AUTH_COOKIE,
    value: token,
    options: {
      httpOnly: true,
      sameSite: 'lax' as const,
      path: '/',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 7,
    },
  }
}

export function clearDriverCookie() {
  return {
    name: DRIVER_AUTH_COOKIE,
    options: {
      httpOnly: true,
      sameSite: 'lax' as const,
      path: '/',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 0,
    },
  }
}
