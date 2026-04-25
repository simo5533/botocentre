/**
 * Admin Authentication Utilities
 * 
 * Admin-specific authentication helpers
 */

import { cookies } from 'next/headers'
import { verifyAdminToken } from './admin/token'
import { prisma } from './db'
import { logger } from './logger'
import { ADMIN_AUTH_COOKIE } from './admin/auth-constants'

export interface AdminPayload {
  adminId: number
  email: string
  role: string
}

/**
 * Require admin authentication
 * Throws error if not authenticated or not admin
 */
export async function requireAdmin(): Promise<AdminPayload> {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get(ADMIN_AUTH_COOKIE)?.value

    if (!token) {
      throw new Error('Non authentifié')
    }

    // Verify token using admin-specific verification
    const payload = verifyAdminToken(token)

    // Check if Prisma Admin model exists
    if (!prisma.admin || typeof (prisma as any).admin?.findUnique !== 'function') {
      logger.error('[admin-auth] Prisma Admin model not available - client needs regeneration')
      throw new Error('Configuration admin invalide: modèle Prisma manquant. Exécutez `npm run prisma:regen`.')
    }

    // Verify admin exists and is active - using minimal select
    let admin
    try {
      admin = await prisma.admin.findUnique({
        where: { id: payload.adminId },
        select: {
          id: true,
          email: true,
          role: true,
          isActive: true,
        },
      })
    } catch (prismaError) {
      // Handle case where Admin model doesn't exist (Prisma client not regenerated)
      if (prismaError instanceof Error && 
          (prismaError.message.includes('admin') || 
           prismaError.message.includes('Cannot read') ||
           typeof (prisma as any).admin === 'undefined')) {
        logger.error('[admin-auth] Prisma Admin model not available - client needs regeneration', {
          error: prismaError.message,
        })
        throw new Error('Configuration admin invalide: modèle Prisma manquant. Exécutez `npm run prisma:regen`.')
      }
      throw prismaError
    }

    if (!admin || !admin.isActive) {
      throw new Error('Administrateur non trouvé ou désactivé')
    }

    return {
      adminId: admin.id,
      email: admin.email,
      role: admin.role,
    }
  } catch (error) {
    logger.error('[admin-auth] Authentication failed', {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    throw new Error('Authentification admin requise')
  }
}

/**
 * Check if user is admin (non-throwing)
 */
export async function isAdmin(): Promise<AdminPayload | null> {
  try {
    return await requireAdmin()
  } catch {
    return null
  }
}

/** Rôles qui ont accès à tout (personnel, paramètres, audit). */
const SUPER_ADMIN_ROLES = ['SUPER_ADMIN', 'ADMIN']

/**
 * Exige un rôle super admin (SUPER_ADMIN ou ADMIN). À utiliser pour Personnel, Paramètres, Audit logs.
 */
export async function requireSuperAdmin(): Promise<AdminPayload> {
  const payload = await requireAdmin()
  const role = (payload.role ?? '').toUpperCase()
  if (!SUPER_ADMIN_ROLES.includes(role)) {
    throw new Error('Accès réservé à l\'administrateur.')
  }
  return payload
}

