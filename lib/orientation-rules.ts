/**
 * Règles d'orientation : choix automatique de la filière selon la meilleure note.
 *
 * CONTRAINTE (choix auto) :
 * - Chaque filière possible a une "matière responsable" (ex. Sciences Math → Mathématiques).
 * - On calcule la moyenne de l'étudiant dans chaque matière responsable (notes validées).
 * - La filière assignée est celle dont la matière responsable donne LA MEILLEURE NOTE à l'étudiant.
 * - En cas d'égalité, on prend la première option dans la liste.
 *
 * Exemple : après Tronc commun, options = 1ère Bac Sciences Maths, Physiques, SVT, etc.
 * - Maths → matière responsable "Mathématiques" ; Physiques → "Sciences physiques" ; SVT → "Sciences".
 * - Si l'étudiant a 14 en Mathématiques, 12 en Sciences physiques, 11 en Sciences → on assigne 1ère Bac Sciences Mathématiques.
 */

import type { PrismaClient } from "@prisma/client"

/** Option (classe cible) → matière responsable (moduleName) : c'est la note dans cette matière qui détermine l'assignation. */
export const OPTION_RESPONSIBLE_SUBJECT: Record<string, string> = {
  // Après 3ème collège → Tronc commun
  "Tronc commun Sciences": "Mathématiques",
  "Tronc commun Lettres et Sciences Humaines": "Français",
  "Tronc commun Technologique": "Sciences",
  "Tronc commun Professionnel": "Sciences",
  // 1ère Bac
  "1ère Bac Sciences Mathématiques": "Mathématiques",
  "1ère Bac Sciences Physiques": "Sciences physiques",
  "1ère Bac Sciences de la Vie et de la Terre": "Sciences",
  "1ère Bac Sciences Humaines": "Français",
  "1ère Bac Lettres": "Français",
  "1ère Bac Sciences et Technologies Électriques": "Sciences physiques",
  "1ère Bac Sciences et Technologies Mécaniques": "Sciences physiques",
  // 2ème Bac
  "2ème Bac Sciences Math A": "Mathématiques",
  "2ème Bac Sciences Math B": "Mathématiques",
  "2ème Bac Sciences Physiques": "Sciences physiques",
  "2ème Bac Sciences de la Vie et de la Terre": "Sciences",
  "2ème Bac Lettres": "Français",
  "2ème Bac Sciences Humaines": "Français",
  "2ème Bac Sciences et Technologies Électriques": "Sciences physiques",
  "2ème Bac Sciences et Technologies Mécaniques": "Sciences physiques",
}

/**
 * Retourne la moyenne par module (notes validées) pour un étudiant sur son année courante.
 * Utilisé pour assigner l'option selon la matière responsable.
 */
export async function getStudentModuleAverages(
  prisma: PrismaClient,
  studentId: number,
  annee: string
): Promise<Record<string, number>> {
  const grades = await prisma.studentGrade.findMany({
    where: { studentId, validatedAt: { not: null } },
    select: { moduleName: true, value: true },
  })
  if (grades.length === 0) return {}

  const byModule: Record<string, number[]> = {}
  for (const g of grades) {
    if (!byModule[g.moduleName]) byModule[g.moduleName] = []
    byModule[g.moduleName].push(g.value)
  }
  const result: Record<string, number> = {}
  for (const [mod, values] of Object.entries(byModule)) {
    result[mod] = values.reduce((a, b) => a + b, 0) / values.length
  }
  return result
}

/**
 * Assigne l'option (filière) automatiquement : pour chaque option possible, on regarde la moyenne
 * de l'étudiant dans la matière responsable ; on choisit l'option où cette note est la plus haute.
 * Contrainte : une seule filière est assignée, celle de la meilleure note (matière responsable).
 */
export async function getAssignedOptionByGrades(
  prisma: PrismaClient,
  studentId: number,
  currentAnnee: string,
  nextClasses: string[]
): Promise<string> {
  const moduleAvgs = await getStudentModuleAverages(prisma, studentId, currentAnnee)
  if (Object.keys(moduleAvgs).length === 0) {
    return nextClasses[0] ?? ""
  }

  let bestOption = nextClasses[0] ?? ""
  let bestScore = -1

  for (const option of nextClasses) {
    const subject = OPTION_RESPONSIBLE_SUBJECT[option]
    const score = subject != null ? (moduleAvgs[subject] ?? -1) : -1
    if (score > bestScore) {
      bestScore = score
      bestOption = option
    }
  }

  return bestOption
}
