import { prisma } from '@/database/db'
import { SOCIAL_CONFIG_KEYS, type SocialLinks } from '@/lib/social-links/constants'

function normalizeUrl(raw: string | null | undefined): string | null {
  const trimmed = (raw ?? '').trim()
  if (!trimmed) return null
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return `https://${trimmed}`
}

function pickUrl(stored: string | null | undefined, envKey: string): string | null {
  const fromDb = normalizeUrl(stored)
  if (fromDb) return fromDb
  return normalizeUrl(process.env[envKey])
}

export async function getSocialLinks(): Promise<SocialLinks> {
  const rows = await prisma.appConfig.findMany({
    where: {
      key: {
        in: [
          SOCIAL_CONFIG_KEYS.websiteUrl,
          SOCIAL_CONFIG_KEYS.facebookUrl,
          SOCIAL_CONFIG_KEYS.instagramUrl,
        ],
      },
    },
  })
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]))

  return {
    websiteUrl: pickUrl(map[SOCIAL_CONFIG_KEYS.websiteUrl], 'NEXT_PUBLIC_WEBSITE_URL'),
    facebookUrl: pickUrl(map[SOCIAL_CONFIG_KEYS.facebookUrl], 'NEXT_PUBLIC_FACEBOOK_URL'),
    instagramUrl: pickUrl(map[SOCIAL_CONFIG_KEYS.instagramUrl], 'NEXT_PUBLIC_INSTAGRAM_URL'),
  }
}
