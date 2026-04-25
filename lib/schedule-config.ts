/**
 * Grille horaire scolaire (début / fin de créneaux).
 * La dernière entrée (16:00) sert de borne de fin pour le dernier cours (ex. 15:30–16:00).
 */

export const SCHEDULE_TIME_OPTIONS = [
  "08:30",
  "09:30",
  "10:30",
  "11:30",
  "12:30",
  "13:30",
  "14:30",
  "15:30",
  "16:00",
] as const

/** Heures supplémentaires pour l’affichage d’anciens créneaux encore en base */
export const SCHEDULE_LEGACY_TIME_SUFFIXES = ["16:30", "17:30", "18:30", "19:30"] as const

export const SCHEDULE_DISPLAY_TIME_OPTIONS = [
  ...SCHEDULE_TIME_OPTIONS,
  ...SCHEDULE_LEGACY_TIME_SUFFIXES,
] as const

/** Pause déjeuner : la génération automatique ne place pas de cours sur cet intervalle */
export const LUNCH_BREAK_START = "12:30"
export const LUNCH_BREAK_END = "13:30"

export function timeOverlap(s1: string, e1: string, s2: string, e2: string): boolean {
  return s1 < e2 && e1 > s2
}

export function overlapsLunchBreak(startTime: string, endTime: string): boolean {
  return timeOverlap(startTime, endTime, LUNCH_BREAK_START, LUNCH_BREAK_END)
}
