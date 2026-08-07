/**
 * Affichage neutre pour cellules de tableau — jamais undefined / null brut.
 */
export function cellText(
  value: string | number | null | undefined,
  emptyLabel = "—",
): string {
  if (value === null || value === undefined) return emptyLabel
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : emptyLabel
  }
  const trimmed = value.trim()
  return trimmed ? trimmed : emptyLabel
}

/**
 * Texte long dans une cellule étroite : tronqué + titre complet au survol.
 */
export function clipTitle(value: string | null | undefined): string | undefined {
  const t = value?.trim()
  return t || undefined
}
