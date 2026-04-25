/**
 * Niveaux scolaires – Système marocain
 * Primaire (6 ans) → Collège (3 ans) → Lycée (3 ans : Tronc commun, 1ère Bac, 2ème Bac)
 * Utilisé dans tous les formulaires et sélections.
 */

/** Niveaux : Primaire, Collège, Lycée */
export const NIVEAUX = ["Primaire", "Collège", "Lycée"] as const
export type Niveau = (typeof NIVEAUX)[number]

/** Enseignement primaire (الابتدائي) – 6 ans, ~6–12 ans */
const PRIMAIRE = [
  "1ère année primaire",
  "2ème année primaire",
  "3ème année primaire",
  "4ème année primaire",
  "5ème année primaire",
  "6ème année primaire",
] as const

/** Enseignement secondaire collégial (الإعدادي) – 3 ans → Brevet */
const COLLEGE = [
  "1ère année collège",
  "2ème année collège",
  "3ème année collège",
] as const

/** Enseignement secondaire qualifiant – Lycée (الثانوي التأهيلي) – 3 ans → Baccalauréat */
const LYCEE = [
  // Tronc commun (1ère année lycée)
  "Tronc commun Sciences",
  "Tronc commun Lettres et Sciences Humaines",
  "Tronc commun Technologique",
  "Tronc commun Professionnel",
  // 1ère année Baccalauréat
  "1ère Bac Sciences Mathématiques",
  "1ère Bac Sciences Physiques",
  "1ère Bac Sciences de la Vie et de la Terre",
  "1ère Bac Sciences Humaines",
  "1ère Bac Lettres",
  "1ère Bac Sciences et Technologies Électriques",
  "1ère Bac Sciences et Technologies Mécaniques",
  // 2ème année Baccalauréat
  "2ème Bac Sciences Math A",
  "2ème Bac Sciences Math B",
  "2ème Bac Sciences Physiques",
  "2ème Bac Sciences de la Vie et de la Terre",
  "2ème Bac Lettres",
  "2ème Bac Sciences Humaines",
  "2ème Bac Sciences et Technologies Électriques",
  "2ème Bac Sciences et Technologies Mécaniques",
] as const

/** Options d'année par niveau (classe) */
export const ANNEE_PAR_NIVEAU: Record<Niveau, readonly string[]> = {
  Primaire: PRIMAIRE,
  Collège: COLLEGE,
  Lycée: LYCEE,
}

/** Toutes les années (ordre primaire → collège → lycée) pour listes globales */
export const TOUTES_ANNEES: string[] = [
  ...PRIMAIRE,
  ...COLLEGE,
  ...LYCEE,
]

/** Ordre numérique pour tri / modules par année (clé = année, valeur = ordre 1..N) */
export const ORDRE_ANNEE: Record<string, number> = (() => {
  const map: Record<string, number> = {}
  TOUTES_ANNEES.forEach((a, i) => {
    map[a] = i + 1
  })
  return map
})()

/** Retourne le niveau pour une année donnée (ex. "1ère année primaire" → "Primaire") */
export function getNiveauForAnnee(annee: string): Niveau | null {
  for (const n of NIVEAUX) {
    if (ANNEE_PAR_NIVEAU[n].includes(annee)) return n
  }
  return null
}

/** Années valides pour la validation (API, formulaires) */
export const ANNEES_VALIDES = TOUTES_ANNEES as readonly string[]

/** Pour compatibilité : libellé "Niveau" au lieu de "Filière" dans l'UI */
export const LABEL_NIVEAU = "Niveau"
export const LABEL_ANNEE = "Classe"

// ---------------------------------------------------------------------------
// Passage / Redoublement : classe(s) suivante(s) et paliers à choix
// ---------------------------------------------------------------------------

/** Classe(s) suivante(s) possibles après une année donnée. Vide si terminal (ex. 2ème Bac). */
export function getNextClasses(annee: string): string[] {
  const i = TOUTES_ANNEES.indexOf(annee)
  if (i < 0) return []

  // Dernière année (2ème Bac) → plus de suite
  if (i >= TOUTES_ANNEES.length - 1) return []

  // 3ème année collège → 4 choix (Tronc commun)
  if (annee === "3ème année collège") {
    return [
      "Tronc commun Sciences",
      "Tronc commun Lettres et Sciences Humaines",
      "Tronc commun Technologique",
      "Tronc commun Professionnel",
    ]
  }

  // Tronc commun (4 options) → 1ère Bac (7 options)
  const troncCommun = [
    "Tronc commun Sciences",
    "Tronc commun Lettres et Sciences Humaines",
    "Tronc commun Technologique",
    "Tronc commun Professionnel",
  ]
  if (troncCommun.includes(annee)) {
    return [
      "1ère Bac Sciences Mathématiques",
      "1ère Bac Sciences Physiques",
      "1ère Bac Sciences de la Vie et de la Terre",
      "1ère Bac Sciences Humaines",
      "1ère Bac Lettres",
      "1ère Bac Sciences et Technologies Électriques",
      "1ère Bac Sciences et Technologies Mécaniques",
    ]
  }

  // 1ère Bac (7 options) → 2ème Bac (8 options)
  const premiereBac = [
    "1ère Bac Sciences Mathématiques",
    "1ère Bac Sciences Physiques",
    "1ère Bac Sciences de la Vie et de la Terre",
    "1ère Bac Sciences Humaines",
    "1ère Bac Lettres",
    "1ère Bac Sciences et Technologies Électriques",
    "1ère Bac Sciences et Technologies Mécaniques",
  ]
  if (premiereBac.includes(annee)) {
    return [
      "2ème Bac Sciences Math A",
      "2ème Bac Sciences Math B",
      "2ème Bac Sciences Physiques",
      "2ème Bac Sciences de la Vie et de la Terre",
      "2ème Bac Lettres",
      "2ème Bac Sciences Humaines",
      "2ème Bac Sciences et Technologies Électriques",
      "2ème Bac Sciences et Technologies Mécaniques",
    ]
  }

  // Cas linéaire : une seule classe suivante
  const next = TOUTES_ANNEES[i + 1]
  return next ? [next] : []
}

/** Vrai si le passage depuis cette année implique un choix d’orientation (plusieurs classes possibles). */
export function hasOrientationChoice(annee: string): boolean {
  const next = getNextClasses(annee)
  return next.length > 1
}

// ---------------------------------------------------------------------------
// Contrainte : choix de filière obligatoire à certains niveaux
// ---------------------------------------------------------------------------

/**
 * Niveaux où le choix de filière est obligatoire (passage vers plusieurs options).
 * - Après 3ème année collège → choix du Tronc commun
 * - Après Tronc commun → choix de la 1ère Bac
 * - Après 1ère Bac → choix de la 2ème Bac
 * À ces niveaux, l'étudiant doit avoir une filière (option) assignée en cas de passage.
 */
export const NIVEAUX_CHOIX_FILIERE_OBLIGATOIRE: readonly string[] = [
  "3ème année collège",
  "Tronc commun Sciences",
  "Tronc commun Lettres et Sciences Humaines",
  "Tronc commun Technologique",
  "Tronc commun Professionnel",
  "1ère Bac Sciences Mathématiques",
  "1ère Bac Sciences Physiques",
  "1ère Bac Sciences de la Vie et de la Terre",
  "1ère Bac Sciences Humaines",
  "1ère Bac Lettres",
  "1ère Bac Sciences et Technologies Électriques",
  "1ère Bac Sciences et Technologies Mécaniques",
]

/** Vrai si, à ce niveau, le passage impose un choix de filière (contrainte : une option doit être assignée). */
export function isNiveauAvecChoixFiliereObligatoire(annee: string): boolean {
  return NIVEAUX_CHOIX_FILIERE_OBLIGATOIRE.includes(annee)
}
