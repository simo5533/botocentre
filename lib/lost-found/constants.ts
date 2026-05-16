export const LOST_FOUND_KIND = {
  LOST: 'LOST',
  FOUND: 'FOUND',
} as const

export const LOST_FOUND_STATUS = {
  OPEN: 'OPEN',
  RETURNED: 'RETURNED',
  ARCHIVED: 'ARCHIVED',
} as const

export const LOST_FOUND_CATEGORIES = [
  'Vêtements',
  'Sac / cartable',
  'Téléphone',
  'Clés',
  'Livres / cahiers',
  'Bijoux',
  'Sport',
  'Autre',
] as const
