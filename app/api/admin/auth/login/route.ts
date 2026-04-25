/**
 * Admin Login API Route
 * 
 * Handles admin authentication
 */

import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/database/db"
import bcrypt from "bcryptjs"
import { stripAnsi } from "@/lib/strip-ansi"
import { logger } from "@/lib/logger"
import { z } from "zod"
import { generateAdminToken } from "@/lib/admin/token"
import { setAdminCookie } from "@/lib/admin/session"
// import { ADMIN_AUTH_COOKIE } from "@/lib/admin/auth-constants" // Unused - using setAdminCookie instead
import { logAuthEvent } from "@/lib/audit"
import { getRequestMetadata } from "@/lib/api/request-helpers"
import { recordAuthSuccess } from "@/lib/metrics/prometheus"

const loginSchema = z.object({
  email: z.string().email("Email invalide"),
  password: z.string().min(1, "Le mot de passe est requis"),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    
    if (process.env.NODE_ENV === 'development') {
      console.log('[admin/login api] Login attempt', { email: body.email })
    }
    logger.info('[admin/login] Login attempt', { email: body.email })
    
    const validationResult = loginSchema.safeParse(body)

    if (!validationResult.success) {
      const fields: Record<string, string[]> = {}
      validationResult.error.errors.forEach((err: { path: (string | number)[]; message: string }) => {
        const path = err.path.join('.')
        if (!fields[path]) fields[path] = []
        fields[path].push(err.message)
      })
      // Ensure consistent JSON format
      return NextResponse.json(
        { success: false, error: 'Validation échouée', code: 'VALIDATION_ERROR', fields },
        { status: 400 }
      )
    }

    const { email, password } = validationResult.data

    // Check if Prisma Admin model exists
    if (!prisma.admin || typeof (prisma as any).admin?.findUnique !== 'function') {
      logger.error('[admin/login] Prisma Admin model not available - client needs regeneration')
      return NextResponse.json(
        { success: false, error: 'Configuration admin invalide: modèle Prisma manquant. Exécutez `npm run prisma:regen` puis `npm run prisma:migrate` pour corriger.', code: 'PRISMA_CONFIG_ERROR' },
        { status: 500 }
      )
    }

    // Find admin by email - using minimal select to avoid type conversion issues
    let admin
    try {
      admin = await prisma.admin.findUnique({
        where: { email },
        select: {
          id: true,
          email: true,
          password: true,
          firstName: true,
          lastName: true,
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
        logger.error('[admin/login] Prisma Admin model not available - client needs regeneration', {
          error: prismaError.message,
        })
        return NextResponse.json(
          { success: false, error: 'Configuration admin invalide: modèle Prisma manquant. Exécutez `npm run prisma:regen` puis `npm run prisma:migrate` pour corriger.', code: 'PRISMA_CONFIG_ERROR' },
          { status: 500 }
        )
      }
      logger.error('[admin/login] Prisma error', {
        error: prismaError instanceof Error ? prismaError : new Error(String(prismaError)),
      })
      return NextResponse.json(
        { success: false, error: 'Erreur lors de la recherche de l\'administrateur. Vérifiez la configuration de la base de données.', code: 'PRISMA_ERROR' },
        { status: 500 }
      )
    }

    if (!admin) {
      if (process.env.NODE_ENV === 'development') {
        console.log('[admin/login api] Invalid credentials', { email })
      }
      return NextResponse.json(
        { success: false, error: 'Email ou mot de passe incorrect', code: 'INVALID_CREDENTIALS' },
        { status: 401 }
      )
    }

    if (!admin.isActive) {
      return NextResponse.json(
        { success: false, error: 'Compte administrateur désactivé', code: 'ACCOUNT_DISABLED' },
        { status: 403 }
      )
    }

    // Professors must use /prof/login (they get a limited dashboard, not admin panel)
    if (admin.role && admin.role.toUpperCase() === 'PROFESSEUR') {
      return NextResponse.json(
        { success: false, error: 'Connexion réservée à l\'espace professeur. Utilisez la page Connexion professeur.', code: 'USE_PROF_LOGIN' },
        { status: 403 }
      )
    }
    const allowedRoles = ['admin', 'scolarite', 'super_admin', 'staff']
    if (!admin.role || !allowedRoles.includes(admin.role.toLowerCase())) {
      logger.warn('[admin/login] Unauthorized role attempt', { email, role: admin.role })
      return NextResponse.json(
        { success: false, error: 'Accès refusé: rôle insuffisant', code: 'INSUFFICIENT_ROLE' },
        { status: 403 }
      )
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, admin.password)

    if (!isValidPassword) {
      if (process.env.NODE_ENV === 'development') {
        console.log('[admin/login api] Invalid password', { email })
      }
      return NextResponse.json(
        { success: false, error: 'Email ou mot de passe incorrect', code: 'INVALID_CREDENTIALS' },
        { status: 401 }
      )
    }

    // Generate admin token
    const accessToken = generateAdminToken({
      adminId: admin.id,
      email: admin.email,
      role: admin.role,
    })

    // STEP A: Diagnostic log
    if (process.env.NODE_ENV !== 'production') {
      console.log('[admin login api] status 200, token length', accessToken.length)
    }

    // Return admin without password ; rôle normalisé en majuscules pour la redirection (SCOLARITE → classes)
    const { password: _, ...adminWithoutPassword } = admin
    const roleNormalized = String(admin.role ?? "").trim().toUpperCase()

    const responseData = {
      success: true as const,
      data: {
        admin: {
          id: adminWithoutPassword.id,
          email: adminWithoutPassword.email,
          firstName: adminWithoutPassword.firstName,
          lastName: adminWithoutPassword.lastName,
          role: roleNormalized,
        },
      },
      timestamp: new Date().toISOString(),
    }

    // Create NextResponse with JSON data
    const response = NextResponse.json(responseData, { status: 200 })

    // Set HTTP-only cookie on the response using helper
    // CRITICAL: Must set cookie on THE SAME response object before returning
    const cookieConfig = setAdminCookie(accessToken)
    response.cookies.set(cookieConfig.name, cookieConfig.value, cookieConfig.options)

    if (process.env.NODE_ENV !== 'production') {
      const verifyCookie = response.cookies.get(cookieConfig.name)
      if (verifyCookie && verifyCookie.value === accessToken) {
        console.log('[admin/login api] ✅ Cookie set successfully', { 
          adminId: admin.id, 
          email: admin.email,
          cookieName: cookieConfig.name
        })
      } else {
        console.error('[admin/login api] ❌ Cookie NOT set correctly!')
      }
    }

    logger.info('[admin/login] Login successful', { email: admin.email, role: admin.role })

    // Get request metadata for audit
    const metadata = getRequestMetadata(req)
    
    // Record metrics
    recordAuthSuccess('admin')
    
    // Log successful login (non-blocking)
    logAuthEvent(
      'ADMIN',
      admin.id,
      'LOGIN',
      metadata.ipAddress || undefined,
      metadata.userAgent || undefined,
      metadata.requestId
    ).catch((err: unknown) => {
      logger.error('[admin/login] Error logging auth event', {
        error: err instanceof Error ? err : new Error(String(err)),
      })
    })
    
    return response
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Erreur serveur'
    if (process.env.NODE_ENV === 'development') {
      console.error('[admin/login api] Error', { error: errorMessage })
    }
    logger.error('[admin/login] Error', {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    return NextResponse.json(
      { success: false, error: stripAnsi(errorMessage), code: 'SERVER_ERROR' },
      { status: 500 }
    )
  }
}

