/**
 * Admin Me API Route
 * 
 * Get current admin information
 */

import { type NextRequest, NextResponse } from "next/server"
import { requireAdmin } from "@/lib/admin-auth"
import { prisma } from "@/database/db"
import { successResponse, errorResponse } from "@/lib/api-response"
import { stripAnsi } from "@/lib/strip-ansi"
import { logger } from "@/lib/logger"
import { z } from "zod"

const updateProfileSchema = z.object({
  firstName: z.string().min(1, "Le prénom est requis").max(100),
  lastName: z.string().min(1, "Le nom est requis").max(100),
})

export async function GET(_req: NextRequest) {
  try {
    const payload = await requireAdmin()

    // Fetch admin details - using minimal select
    const admin = await prisma.admin.findUnique({
      where: { id: payload.adminId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    })

    if (!admin) {
      return errorResponse('Administrateur non trouvé', 404, 'ADMIN_NOT_FOUND')
    }

    const adminNormalized = {
      ...admin,
      role: String(admin.role ?? '').trim().toUpperCase(),
    }
    return successResponse({ admin: adminNormalized })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Erreur serveur'
    logger.error('[admin/me] Error', {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    return errorResponse(
      stripAnsi(errorMessage),
      401
    )
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const payload = await requireAdmin()
    const body = await req.json()

    const validationResult = updateProfileSchema.safeParse(body)

    if (!validationResult.success) {
      return NextResponse.json(
        { success: false, error: 'Validation échouée', code: 'VALIDATION_ERROR' },
        { status: 400 }
      )
    }

    const { firstName, lastName } = validationResult.data

    // Update admin profile
    const admin = await prisma.admin.update({
      where: { id: payload.adminId },
      data: { firstName, lastName },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    })

    return NextResponse.json({
      success: true,
      data: { admin },
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Erreur serveur'
    logger.error('[admin/me] Update error', {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    return NextResponse.json(
      { success: false, error: stripAnsi(errorMessage), code: 'SERVER_ERROR' },
      { status: 500 }
    )
  }
}

