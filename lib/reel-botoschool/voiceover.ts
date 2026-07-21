/**
 * Voix off + sous-titres dynamiques — Reel Premium v4
 */

export const VOICEOVER_SCRIPT = `Encore WhatsApp, Excel et papiers pour gérer votre école ?
Résultat : communication dispersée, suivi compliqué, et trop de tâches manuelles.
Avec BotoSchool, toute la gestion scolaire est centralisée dans une seule plateforme intelligente.
Administration, parents, élèves et professeurs restent connectés, avec notifications, suivi scolaire et transport live.
Vous gagnez du temps, vous pilotez mieux, et votre école devient plus fluide, plus moderne, plus organisée.
BotoSchool, le portail intelligent des écoles privées au Maroc. Demandez une démonstration.`

export type SubtitleCue = {
  index: number
  startMs: number
  endMs: number
  text: string
  highlight?: string[]
}

export const SUBTITLE_CUES: SubtitleCue[] = [
  {
    index: 1,
    startMs: 0,
    endMs: 3000,
    text: "Encore WhatsApp, Excel et papiers pour gérer votre école ?",
    highlight: ["WhatsApp", "Excel", "papiers"],
  },
  {
    index: 2,
    startMs: 3000,
    endMs: 8000,
    text: "Résultat : communication dispersée, suivi compliqué, et trop de tâches manuelles.",
    highlight: ["communication dispersée", "suivi compliqué", "tâches manuelles"],
  },
  {
    index: 3,
    startMs: 8000,
    endMs: 13000,
    text: "Avec BotoSchool, toute la gestion scolaire est centralisée dans une seule plateforme intelligente.",
    highlight: ["BotoSchool", "centralisée", "plateforme intelligente"],
  },
  {
    index: 4,
    startMs: 13000,
    endMs: 21000,
    text: "Administration, parents, élèves et professeurs restent connectés, avec notifications, suivi scolaire et transport live.",
    highlight: ["parents", "professeurs", "élèves", "transport live", "suivi scolaire"],
  },
  {
    index: 5,
    startMs: 21000,
    endMs: 27000,
    text: "Vous gagnez du temps, vous pilotez mieux, et votre école devient plus fluide, plus moderne, plus organisée.",
    highlight: ["temps", "pilotez", "fluide", "moderne", "organisée"],
  },
  {
    index: 6,
    startMs: 27000,
    endMs: 30000,
    text: "BotoSchool, le portail intelligent des écoles privées au Maroc. Demandez une démonstration.",
    highlight: ["BotoSchool", "portail intelligent", "Maroc", "démonstration"],
  },
]

export function getActiveSubtitle(elapsedMs: number): SubtitleCue | null {
  return SUBTITLE_CUES.find((c) => elapsedMs >= c.startMs && elapsedMs < c.endMs) ?? null
}

export function subtitlesToSrt(cues: SubtitleCue[]): string {
  const pad = (n: number) => String(n).padStart(2, "0")
  const toTime = (ms: number) => {
    const h = pad(Math.floor(ms / 3600000))
    const m = pad(Math.floor((ms % 3600000) / 60000))
    const s = pad(Math.floor((ms % 60000) / 1000))
    const msP = String(ms % 1000).padStart(3, "0")
    return `${h}:${m}:${s},${msP}`
  }
  return cues.map((c) => `${c.index}\n${toTime(c.startMs)} --> ${toTime(c.endMs)}\n${c.text}\n`).join("\n")
}

/** Plans détaillés — 18 à 28 micro-événements sur 30s */
export const SHOT_LIST = [
  { id: "1A", scene: "Hook", time: "0:00.0", shot: "WhatsApp entre — fond animé + titre mot par mot" },
  { id: "1B", scene: "Hook", time: "0:00.3", shot: "Excel + motion blur" },
  { id: "1C", scene: "Hook", time: "0:00.6", shot: "Papiers + appels" },
  { id: "1D", scene: "Hook", time: "0:01.0", shot: "Absences + retards" },
  { id: "1E", scene: "Hook", time: "0:01.4", shot: "Notifications qui s'accumulent" },
  { id: "1F", scene: "Hook", time: "0:02.0", shot: "Plume lumineuse entre" },
  { id: "1G", scene: "Hook", time: "0:02.6", shot: "Aspiration vers le centre" },
  { id: "2A", scene: "Problèmes", time: "0:03.0", shot: "Titre + card Communication dispersée" },
  { id: "2B", scene: "Problèmes", time: "0:04.5", shot: "Card Suivi difficile + badge alerte" },
  { id: "2C", scene: "Problèmes", time: "0:06.0", shot: "Card Organisation lourde + Excel" },
  { id: "2D", scene: "Problèmes", time: "0:07.4", shot: "Plume relie les problèmes · Boto analyse" },
  { id: "3A", scene: "Transformation", time: "0:08.0", shot: "Plume wipe traverse l'écran" },
  { id: "3B", scene: "Transformation", time: "0:08.9", shot: "Data lines cyan + aspiration" },
  { id: "3C", scene: "Transformation", time: "0:10.0", shot: "Dashboard reveal + stats" },
  { id: "3D", scene: "Transformation", time: "0:11.2", shot: "Notifications + transport live mini" },
  { id: "3E", scene: "Transformation", time: "0:12.4", shot: "Tête Boto assistant + micro glitch" },
  { id: "4A", scene: "Plateforme", time: "0:13.0", shot: "Noyau BotoSchool + Administration active" },
  { id: "4B", scene: "Plateforme", time: "0:14.5", shot: "Parents + notification instantanée" },
  { id: "4C", scene: "Plateforme", time: "0:15.3", shot: "Professeurs + suivi classe" },
  { id: "4D", scene: "Plateforme", time: "0:16.1", shot: "Élèves + progression" },
  { id: "4E", scene: "Plateforme", time: "0:17.0", shot: "Transport live module" },
  { id: "4F", scene: "Plateforme", time: "0:19.0", shot: "Notification parent envoyée" },
  { id: "5A", scene: "Bénéfices", time: "0:21.0", shot: "Gain de temps + check" },
  { id: "5B", scene: "Bénéfices", time: "0:21.8", shot: "Communication fluide" },
  { id: "5C", scene: "Bénéfices", time: "0:22.6", shot: "Transport live" },
  { id: "5D", scene: "Bénéfices", time: "0:23.4", shot: "Pilotage intelligent" },
  { id: "5E", scene: "Bénéfices", time: "0:24.2", shot: "Suivi scolaire clair" },
  { id: "5F", scene: "Bénéfices", time: "0:26.0", shot: "Plume prépare CTA" },
  { id: "6A", scene: "CTA", time: "0:27.0", shot: "Plume dessine le logo" },
  { id: "6B", scene: "CTA", time: "0:28.2", shot: "Slogan + botoschool.ma" },
  { id: "6C", scene: "CTA", time: "0:29.2", shot: "Bouton démo + pulse final" },
] as const

export const TEXT_ANIMATIONS = [
  { element: "Titres scène", style: "mot par mot · slide Y 12px · scale 96→100% · blur→sharp · 0.35s" },
  { element: "Mots clés", style: "cyan #38BDF8 · glow · underline lumineux · micro pulse" },
  { element: "Cards", style: "icône → titre → sous-texte · slide + opacity · rebond subtil" },
  { element: "Sous-titres", style: "phrase/mot · pop mots clés · fond blur 35% · 46px Manrope SemiBold" },
  { element: "CTA", style: "plume reveal · slogan progressif · bouton glow pulse" },
] as const

export const SCENE_EFFECTS = {
  hook: ["cards chaos stagger", "shake contrôlé", "pop notifications", "plume aspiration", "motion blur"],
  problem: ["slide cards 82%", "badge alerte", "icône glow", "Boto analyse", "plume trace", "lettre fond 6%"],
  solution: ["plume wipe", "aspiration centre", "data lines", "dashboard build", "micro glitch IA", "zoom caméra"],
  platform: ["noyau central", "focus rotation 0.8s", "data flow", "notif parent", "Boto près noyau"],
  benefits: ["push 0.8s/card", "check animé", "plume validation", "profondeur cards"],
  cta: ["plume draw logo", "halo cyan", "dashboard flou", "Boto discret", "pulse CTA"],
} as const
