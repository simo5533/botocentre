/**
 * Grille horaire scolaire (début / fin de créneaux).
 * Inclut les horaires classiques (génération auto) + horaires Excel (08:00, 10:15…).
 */

/** Horaires utilisés par la génération automatique */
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

/**
 * Grille d'affichage complète : doit couvrir les imports Excel
 * (ex. 08:00–09:00, 10:15–11:15, 15:45–16:45) et les créneaux générés.
 */
export const SCHEDULE_DISPLAY_TIME_OPTIONS = [
  "08:00",
  "08:30",
  "09:00",
  "09:30",
  "10:00",
  "10:15",
  "10:30",
  "11:00",
  "11:15",
  "11:30",
  "12:00",
  "12:15",
  "12:30",
  "13:00",
  "13:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "15:45",
  "16:00",
  "16:30",
  "16:45",
  "17:00",
  "17:30",
  "18:00",
  "18:30",
  "19:00",
  "19:30",
  "20:00",
  "20:30",
  "21:00",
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

/** Normalise "8:00" / "08h00" → "08:00" */
export function normalizeScheduleTime(raw: string): string {
  const s = String(raw ?? "")
    .trim()
    .replace(/h/gi, ":")
  const m = s.match(/^(\d{1,2}):(\d{2})$/)
  if (!m) return s
  return `${m[1].padStart(2, "0")}:${m[2]}`
}

/**
 * Axe horaire pour l'affichage : base + toutes les heures start/end des créneaux.
 * Ainsi l'emploi du temps Excel s'affiche aux bonnes lignes (pas décalé sur 08:30…).
 */
export function buildScheduleTimeAxis(
  slots: { startTime: string; endTime: string }[],
  base: readonly string[] = SCHEDULE_DISPLAY_TIME_OPTIONS
): string[] {
  const set = new Set<string>(base.map((t) => normalizeScheduleTime(t)))
  for (const s of slots) {
    set.add(normalizeScheduleTime(s.startTime))
    set.add(normalizeScheduleTime(s.endTime))
  }
  return [...set].sort()
}

/** Index de ligne pour un horaire sur un axe donné (exact, sinon dernière heure ≤ t). */
export function timeToRowIndex(time: string, axis: string[]): number {
  const t = normalizeScheduleTime(time)
  const exact = axis.indexOf(t)
  if (exact >= 0) return exact
  let best = 0
  for (let i = 0; i < axis.length; i++) {
    if (axis[i]! <= t) best = i
    else break
  }
  return best
}
