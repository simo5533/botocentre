/**
 * Timeline Reel Premium v4 — 30s · 1080×1920 · 6 scènes · signature BotoSchool
 */

export type ReelSceneKey = "hook" | "problem" | "solution" | "platform" | "benefits" | "cta"

export type ReelScene = {
  key: ReelSceneKey
  startMs: number
  endMs: number
  title: string
  screenText: string[]
}

export const REEL_SCENES: ReelScene[] = [
  {
    key: "hook",
    startMs: 0,
    endMs: 3000,
    title: "Hook — chaos administratif",
    screenText: ["Votre école perd du temps"],
  },
  {
    key: "problem",
    startMs: 3000,
    endMs: 8000,
    title: "Problèmes — dispersion",
    screenText: ["Le problème n'est pas l'école.", "C'est la dispersion."],
  },
  {
    key: "solution",
    startMs: 8000,
    endMs: 13000,
    title: "Transformation — BotoSchool centralise",
    screenText: ["BotoSchool centralise tout", "Une plateforme. Toute l'école."],
  },
  {
    key: "platform",
    startMs: 13000,
    endMs: 21000,
    title: "Plateforme connectée",
    screenText: ["Toute l'école connectée"],
  },
  {
    key: "benefits",
    startMs: 21000,
    endMs: 27000,
    title: "Bénéfices",
    screenText: ["Plus simple. Plus rapide. Plus intelligent."],
  },
  {
    key: "cta",
    startMs: 27000,
    endMs: 30000,
    title: "CTA final",
    screenText: [
      "BotoSchool",
      "Le portail intelligent des écoles privées au Maroc",
      "Demandez une démonstration",
      "botoschool.ma",
    ],
  },
]

export const REEL_DURATION_MS = 30000
export const REEL_WIDTH = 1080
export const REEL_HEIGHT = 1920
export const REEL_FPS = 30

export function getActiveReelScene(elapsedMs: number): ReelScene {
  const clamped = Math.min(Math.max(elapsedMs, 0), REEL_DURATION_MS - 1)
  return REEL_SCENES.find((s) => clamped >= s.startMs && clamped < s.endMs) ?? REEL_SCENES[REEL_SCENES.length - 1]
}

export function getReelSceneProgress(elapsedMs: number, scene: ReelScene): number {
  const d = scene.endMs - scene.startMs
  return d <= 0 ? 1 : Math.min(Math.max((elapsedMs - scene.startMs) / d, 0), 1)
}

export function getGlobalProgress(elapsedMs: number): number {
  return Math.min(Math.max(elapsedMs / REEL_DURATION_MS, 0), 1)
}
