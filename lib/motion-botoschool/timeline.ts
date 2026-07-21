/**
 * Timeline motion BotoSchool — ~60 secondes
 * Modifier les durées ici pour ajuster le rythme de la vidéo.
 */

export type SceneKey =
  | "intro"
  | "problems"
  | "portal"
  | "modules"
  | "intelligent"
  | "transport"
  | "benefits"
  | "cta"

export type MotionScene = {
  key: SceneKey
  /** Début en millisecondes */
  startMs: number
  /** Fin en millisecondes */
  endMs: number
  /** Titre affiché (debug / accessibilité) */
  title: string
}

/** SCÈNE 1 — 0s à 5s */
/** SCÈNE 2 — 5s à 12s */
/** SCÈNE 3 — 12s à 20s */
/** SCÈNE 4 — 20s à 32s */
/** SCÈNE 5 — 32s à 42s */
/** SCÈNE 6 — 42s à 50s */
/** SCÈNE 7 — 50s à 57s */
/** SCÈNE 8 — 57s à 60s */

export const MOTION_SCENES: MotionScene[] = [
  { key: "intro", startMs: 0, endMs: 5000, title: "Intro — Logo & tagline" },
  { key: "problems", startMs: 5000, endMs: 12000, title: "Problèmes écoles" },
  { key: "portal", startMs: 12000, endMs: 20000, title: "Portail unifié" },
  { key: "modules", startMs: 20000, endMs: 32000, title: "Modules quotidiens" },
  { key: "intelligent", startMs: 32000, endMs: 42000, title: "Fonctions intelligentes" },
  { key: "transport", startMs: 42000, endMs: 50000, title: "Transport live" },
  { key: "benefits", startMs: 50000, endMs: 57000, title: "Bénéfices" },
  { key: "cta", startMs: 57000, endMs: 60000, title: "Call to action" },
]

export const TOTAL_DURATION_MS = 60000

export const STAGE_WIDTH = 1920
export const STAGE_HEIGHT = 1080

export function getActiveScene(elapsedMs: number): MotionScene {
  const clamped = Math.min(Math.max(elapsedMs, 0), TOTAL_DURATION_MS - 1)
  return (
    MOTION_SCENES.find((s) => clamped >= s.startMs && clamped < s.endMs) ??
    MOTION_SCENES[MOTION_SCENES.length - 1]
  )
}

/** Progression locale 0 → 1 dans la scène active */
export function getSceneProgress(elapsedMs: number, scene: MotionScene): number {
  const duration = scene.endMs - scene.startMs
  if (duration <= 0) return 1
  return Math.min(Math.max((elapsedMs - scene.startMs) / duration, 0), 1)
}
