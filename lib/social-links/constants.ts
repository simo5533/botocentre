export const SOCIAL_CONFIG_KEYS = {
  websiteUrl: 'social.websiteUrl',
  facebookUrl: 'social.facebookUrl',
  instagramUrl: 'social.instagramUrl',
} as const

export type SocialLinks = {
  websiteUrl: string | null
  facebookUrl: string | null
  instagramUrl: string | null
}
