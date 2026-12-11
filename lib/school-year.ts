/**
 * Année scolaire (ex. 2024-2025).
 * Si une valeur est enregistrée dans AppConfig (currentSchoolYear), elle est utilisée ;
 * sinon calcul automatique à partir de la date (septembre = début d'année).
 */

import type { PrismaClient } from "@prisma/client"

const KEY = "currentSchoolYear"
const REGEX = /^\d{4}-\d{4}$/

/** Calcule l'année scolaire courante à partir de la date (ex. 2024-2025). */
export function computeCurrentSchoolYear(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1
  if (month >= 9) return `${year}-${year + 1}`
  return `${year - 1}-${year}`
}

/** Retourne l'année scolaire en cours : AppConfig si définie, sinon calcul. */
export async function getCurrentSchoolYear(prisma: Pick<PrismaClient, "appConfig">): Promise<string> {
  const row = await prisma.appConfig.findUnique({
    where: { key: KEY },
  })
  if (row?.value && REGEX.test(row.value)) return row.value
  return computeCurrentSchoolYear()
}

/** Valide le format d'une année scolaire (YYYY-YYYY). */
export function isValidSchoolYear(value: string): boolean {
  return REGEX.test(value.trim())
}

/**
 * Année suivante (ex. 2024-2025 → 2025-2026). Exige deux années consécutives (Y+1 / Y+2).
 */
export function nextSchoolYear(value: string): string | null {
  const s = value.trim()
  const m = /^(\d{4})-(\d{4})$/.exec(s)
  if (!m) return null
  const y1 = parseInt(m[1], 10)
  const y2 = parseInt(m[2], 10)
  if (y2 !== y1 + 1) return null
  return `${y1 + 1}-${y2 + 1}`
}
