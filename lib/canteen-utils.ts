/**
 * Utilitaires cantine : début de semaine (lundi), vérification 24h pour résa à la journée.
 */

/** Retourne le lundi 00h00 de la semaine contenant la date (ISO string pour comparaison). */
export function getWeekStart(date: Date): Date {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  const day = d.getDay()
  const diff = day === 0 ? -6 : 1 - day
  d.setDate(d.getDate() + diff)
  return d
}

/** Clé de semaine pour stockage : YYYY-MM-DD du lundi. */
export function getWeekStartKey(date: Date): string {
  const m = getWeekStart(date)
  return m.toISOString().slice(0, 10)
}

/** Vérifie que la date de repas est au moins 24h après maintenant (résa à la journée). */
export function isAtLeast24hInAdvance(mealDate: Date): boolean {
  const now = new Date()
  const minDate = new Date(now)
  minDate.setHours(minDate.getHours() + 24)
  return mealDate >= minDate
}

/** Jours de la semaine (lundi = 1). */
export const DAY_NAMES: Record<number, string> = {
  1: "Lundi",
  2: "Mardi",
  3: "Mercredi",
  4: "Jeudi",
  5: "Vendredi",
  6: "Samedi",
  7: "Dimanche",
}
