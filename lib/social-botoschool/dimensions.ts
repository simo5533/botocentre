/** Dimensions export social media */

export type SocialFormat = "feed" | "square"

export const SOCIAL_FORMATS: Record<
  SocialFormat,
  { width: number; height: number; label: string; ratio: string }
> = {
  feed: { width: 1080, height: 1350, label: "1080 × 1350", ratio: "4:5" },
  square: { width: 1080, height: 1080, label: "1080 × 1080", ratio: "1:1" },
}

export const SOCIAL_BRAND = {
  blueDeep: "#082B50",
  blueNight: "#020918",
  blue: "#0B3A67",
  blueIa: "#1D6FFF",
  cyan: "#38BDF8",
  light: "#EAF4FF",
  gold: "#F5B63B",
  text: "#102A43",
} as const
