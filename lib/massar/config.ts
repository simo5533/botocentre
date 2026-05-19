import { prisma } from '@/database/db'
import {
  MASSAR_CONFIG_KEYS,
  MASSAR_DEFAULT_PORTAL_URL,
} from '@/lib/massar/constants'

export type MassarConfig = {
  enabled: boolean
  portalUrl: string
  apiBaseUrl: string | null
  establishmentCode: string | null
}

export async function getMassarConfig(): Promise<MassarConfig> {
  const keys = Object.values(MASSAR_CONFIG_KEYS)
  const rows = await prisma.appConfig.findMany({
    where: { key: { in: keys } },
  })
  const map = new Map(rows.map((r) => [r.key, r.value]))

  const envApi = process.env.MASSAR_API_BASE_URL?.trim() || null
  const dbApi = map.get(MASSAR_CONFIG_KEYS.apiBaseUrl)?.trim() || null

  return {
    enabled: map.get(MASSAR_CONFIG_KEYS.enabled) === 'true',
    portalUrl: map.get(MASSAR_CONFIG_KEYS.portalUrl)?.trim() || MASSAR_DEFAULT_PORTAL_URL,
    apiBaseUrl: envApi || dbApi,
    establishmentCode: map.get(MASSAR_CONFIG_KEYS.establishmentCode)?.trim() || null,
  }
}

export async function setMassarConfig(partial: Partial<MassarConfig>): Promise<void> {
  const upserts: { key: string; value: string }[] = []
  if (partial.enabled !== undefined) {
    upserts.push({ key: MASSAR_CONFIG_KEYS.enabled, value: partial.enabled ? 'true' : 'false' })
  }
  if (partial.portalUrl !== undefined) {
    upserts.push({ key: MASSAR_CONFIG_KEYS.portalUrl, value: partial.portalUrl.trim() })
  }
  if (partial.apiBaseUrl !== undefined) {
    upserts.push({
      key: MASSAR_CONFIG_KEYS.apiBaseUrl,
      value: partial.apiBaseUrl?.trim() ?? '',
    })
  }
  if (partial.establishmentCode !== undefined) {
    upserts.push({
      key: MASSAR_CONFIG_KEYS.establishmentCode,
      value: partial.establishmentCode?.trim() ?? '',
    })
  }
  for (const row of upserts) {
    await prisma.appConfig.upsert({
      where: { key: row.key },
      create: row,
      update: { value: row.value },
    })
  }
}
