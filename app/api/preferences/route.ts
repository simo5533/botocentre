// User Preferences API - Visual Personalization
// GET: Retrieve user preferences
// POST: Update user preferences

import { type NextRequest } from "next/server"
import { prisma } from "@/database/db"
import { requireAuth } from "@/lib/auth"
import { successResponse, errorResponse } from "@/lib/api-response"
import { ValidationError } from "@/lib/errors"
import { logger } from "@/lib/logger"
import { z } from "zod"

const preferencesSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']).optional(),
  effectsLevel: z.enum(['off', 'low', 'medium', 'high']).optional(),
  reduceMotion: z.boolean().optional(),
  accentColor: z.string().nullable().optional(),
  animatedBackground: z.boolean().optional(),
  enableParticles: z.boolean().optional(),
  enable3DTilt: z.boolean().optional(),
  enableShimmer: z.boolean().optional(),
  enableGlassmorphism: z.boolean().optional(),
})

/**
 * ROOT CAUSE: 500 error was caused by:
 * - Missing studentId (admin users)
 * - Missing userPreferences table or DB connection issues
 * - Unhandled Prisma errors
 * 
 * FIX: Always return default preferences on any error
 * - Never crash the assistant page
 * - Return 200 with defaults if DB fails
 */
export async function GET(_req: NextRequest) {
  // Default preferences to return on any error
  const defaultPreferences = {
    theme: 'system' as const,
    effectsLevel: 'medium' as const,
    reduceMotion: false,
    accentColor: null,
    animatedBackground: true,
    enableParticles: false,
    enable3DTilt: true,
    enableShimmer: true,
    enableGlassmorphism: true,
  }

  try {
    const payload = await requireAuth()
    const studentId = payload.studentId

    // If no studentId (e.g., admin user), return defaults
    if (!studentId) {
      logger.warn("[preferences] No studentId, returning defaults")
      return successResponse({ preferences: defaultPreferences })
    }

    try {
      // Get or create preferences
      let preferences = await prisma.userPreferences.findUnique({
        where: { studentId: studentId as number }, // Type assertion: we know studentId is number here
      })

      // Create default preferences if not exists
      if (!preferences) {
        try {
          preferences = await prisma.userPreferences.create({
            data: {
              studentId: studentId as number, // Type assertion: we know studentId is number here
              ...defaultPreferences,
            },
          })
        } catch (createError) {
          // If create fails (table missing, constraint, etc.), return defaults
          logger.warn("[preferences] Failed to create preferences, returning defaults", {
            error: String(createError),
          })
          return successResponse({ preferences: defaultPreferences })
        }
      }

      return successResponse({ preferences })
    } catch (dbError) {
      // Any DB error (table missing, connection, etc.) -> return defaults
      logger.error("[preferences] DB error, returning defaults", { error: String(dbError) })
      return successResponse({ preferences: defaultPreferences })
    }
  } catch (error) {
    // Auth error or any other error -> return defaults (don't break the page)
    logger.error("[preferences] ERROR fetching, returning defaults", {
      error: error instanceof Error ? error.message : String(error),
    })
    return successResponse({ preferences: defaultPreferences })
  }
}

export async function POST(req: NextRequest) {
  try {
    const payload = await requireAuth()
    const studentId = payload.studentId

    // If no studentId (e.g., admin user), return error
    if (!studentId) {
      return errorResponse("Préférences disponibles uniquement pour les étudiants", 403, "FORBIDDEN")
    }

    const body = await req.json()

    // Validate input
    const validationResult = preferencesSchema.safeParse(body)
    if (!validationResult.success) {
      const fields: Record<string, string[]> = {}
      validationResult.error.errors.forEach((err) => {
        const path = err.path.join('.')
        if (!fields[path]) fields[path] = []
        fields[path].push(err.message)
      })
      return errorResponse('Validation échouée', 400, 'VALIDATION_ERROR', fields)
    }

    const data = validationResult.data

    // Validate accentColor JSON if provided
    if (data.accentColor !== undefined && data.accentColor !== null) {
      try {
        JSON.parse(data.accentColor)
      } catch {
        return errorResponse('accentColor doit être un JSON valide', 400, 'VALIDATION_ERROR')
      }
    }

    // Update or create preferences
    const preferences = await prisma.userPreferences.upsert({
      where: { studentId },
      update: {
        ...data,
        updatedAt: new Date(),
      },
      create: {
        studentId,
        theme: data.theme || 'system',
        effectsLevel: data.effectsLevel || 'medium',
        reduceMotion: data.reduceMotion ?? false,
        accentColor: data.accentColor ?? null,
        animatedBackground: data.animatedBackground ?? true,
        enableParticles: data.enableParticles ?? false,
        enable3DTilt: data.enable3DTilt ?? true,
        enableShimmer: data.enableShimmer ?? true,
        enableGlassmorphism: data.enableGlassmorphism ?? true,
      },
    })

    return successResponse({ preferences })
  } catch (error) {
    if (error instanceof ValidationError) {
      return errorResponse(error.message, error.statusCode, error.code, error.fields)
    }
    logger.error("[preferences] ERROR updating", error)
    return errorResponse("Erreur serveur", 500)
  }
}

