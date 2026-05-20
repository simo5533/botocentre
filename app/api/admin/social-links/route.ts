import { type NextRequest } from 'next/server'
import { z } from 'zod'
import { requireAdmin } from '@/lib/admin-auth'
import { prisma } from '@/database/db'
import { successResponse, errorResponse } from '@/lib/api-response'
import { getSocialLinks } from '@/lib/social-links/get-social-links'
import { SOCIAL_CONFIG_KEYS } from '@/lib/social-links/constants'

const optionalUrl = z
  .string()
  .max(500)
  .optional()
  .nullable()
  .transform((v) => (v == null ? null : v.trim() || null))

const patchSchema = z.object({
  websiteUrl: optionalUrl,
  facebookUrl: optionalUrl,
  instagramUrl: optionalUrl,
})

export async function GET() {
  try {
    await requireAdmin()
    return successResponse(await getSocialLinks())
  } catch (e) {
    return errorResponse(e instanceof Error ? e.message : 'Erreur', 401)
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await requireAdmin()
    const body = await req.json()
    const parsed = patchSchema.safeParse(body)
    if (!parsed.success) {
      return errorResponse('Données invalides', 400)
    }

    const entries: [string, string | null][] = []
    if (parsed.data.websiteUrl !== undefined) {
      entries.push([SOCIAL_CONFIG_KEYS.websiteUrl, parsed.data.websiteUrl])
    }
    if (parsed.data.facebookUrl !== undefined) {
      entries.push([SOCIAL_CONFIG_KEYS.facebookUrl, parsed.data.facebookUrl])
    }
    if (parsed.data.instagramUrl !== undefined) {
      entries.push([SOCIAL_CONFIG_KEYS.instagramUrl, parsed.data.instagramUrl])
    }

    for (const [key, value] of entries) {
      if (value === null) {
        await prisma.appConfig.deleteMany({ where: { key } })
      } else {
        await prisma.appConfig.upsert({
          where: { key },
          update: { value },
          create: { key, value },
        })
      }
    }

    return successResponse(await getSocialLinks())
  } catch (e) {
    return errorResponse(e instanceof Error ? e.message : 'Erreur', 500)
  }
}
