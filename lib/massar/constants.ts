export const MASSAR_ENTITY = {
  ABSENCE: 'ABSENCE',
  GRADE: 'GRADE',
} as const

export type MassarEntityType = (typeof MASSAR_ENTITY)[keyof typeof MASSAR_ENTITY]

export const MASSAR_SYNC_STATUS = {
  PENDING: 'PENDING',
  SYNCED: 'SYNCED',
  FAILED: 'FAILED',
  SKIPPED: 'SKIPPED',
} as const

export type MassarSyncStatus = (typeof MASSAR_SYNC_STATUS)[keyof typeof MASSAR_SYNC_STATUS]

export const MASSAR_CONFIG_KEYS = {
  enabled: 'massar.enabled',
  portalUrl: 'massar.portalUrl',
  apiBaseUrl: 'massar.apiBaseUrl',
  establishmentCode: 'massar.establishmentCode',
} as const

export const MASSAR_DEFAULT_PORTAL_URL = 'https://massar.men.gov.ma/'
