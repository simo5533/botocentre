/**
 * Admin Authentication Utilities
 * 
 * Admin-specific authentication helpers
 */

import { cookies } from 'next/headers'
import { verifyAdminToken } from './admin/token'
import { prisma } from '@/database/db'
import { logger } from './logger'
import { ADMIN_AUTH_COOKIE, canAccessAdminPortal } from './admin/auth-constants'
import { PRISMA_ADMIN_SETUP_MESSAGE } from '@/lib/admin-prisma-setup-message'
import { interpretAdminLoginPrismaError } from '@/lib/prisma-admin-login-errors'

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
      const mapped = interpretAdminLoginPrismaError(prismaError)
      logger.error('[admin-auth] prisma.admin.findUnique failed', {
        code: mapped.code,
        raw: prismaError instanceof Error ? prismaError.message : String(prismaError),
      })
      throw new Error(mapped.error)
    }

    if (!admin || !admin.isActive) {
      throw new Error('Administrateur non trouvé ou désactivé')
    }

    if (!canAccessAdminPortal(admin.role)) throw new Error('Accès administrateur refusé')

    return {
      adminId: admin.id,
      email: admin.email,
      role: admin.role,
    }
  } catch (error) {
    logger.error('[admin-auth] Authentication failed', {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    if (error instanceof Error) {
      const m = error.message
      const tokenMasked =
        m === 'Token expiré' ||
        m === 'Token invalide' ||
        m === 'Token is not an admin token' ||
        m === 'Erreur de vérification du token'
      if (tokenMasked) {
        throw new Error('Authentification admin requise')
      }
      if (m.includes('JWT_SECRET') && process.env.NODE_ENV === 'production') {
        throw new Error('Authentification admin requise')
      }
      if (
        m === PRISMA_ADMIN_SETUP_MESSAGE ||
        m.startsWith('Configuration admin invalide') ||
        m === 'Non authentifié' ||
        m.includes('Administrateur non trouvé') ||
        m.startsWith('Connexion à la base') ||
        m.startsWith('DATABASE_URL dans') ||
        m.startsWith('Authentification refusée par PostgreSQL') ||
        m.startsWith("La base de données indiquée") ||
        m.startsWith('Le serveur de base de données') ||
        m.startsWith('La connexion à la base') ||
        m.startsWith('La table des administrateurs') ||
        m.startsWith('Une table attendue est absente') ||
        m.startsWith('Erreur base de données') ||
        m.startsWith("Erreur lors de la recherche de l'administrateur")
      ) {
        throw error
      }
    }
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

