// User Preferences API - Visual Personalization
// GET: Retrieve user preferences
// POST: Update user preferences

import { type NextRequest } from "next/server"
import { prisma } from "@/lib/db"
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

export async function GET(req: NextRequest) {
  try {
    const payload = await requireAuth()
    const studentId = payload.studentId

    // Get or create preferences
    let preferences = await prisma.userPreferences.findUnique({
      where: { studentId },
    })

    // Create default preferences if not exists
    if (!preferences) {
      preferences = await prisma.userPreferences.create({
        data: {
          studentId,
          theme: 'system',
          effectsLevel: 'medium',
          reduceMotion: false,
          animatedBackground: true,
          enableParticles: false,
          enable3DTilt: true,
          enableShimmer: true,
          enableGlassmorphism: true,
        },
      })
    }

    return successResponse({ preferences })
  } catch (error) {
    logger.error("[preferences] ERROR fetching", error)
    return errorResponse("Erreur serveur", 500)
  }
}

export async function POST(req: NextRequest) {
  try {
    const payload = await requireAuth()
    const studentId = payload.studentId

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

