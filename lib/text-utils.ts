/**
 * Utilitaires de traitement de texte pour le Chat Assistant
 * 
 * Ce module fournit des fonctions de normalisation, tokenisation,
 * et fuzzy matching pour améliorer la compréhension des questions
 * même avec des fautes d'orthographe, accents manquants, etc.
 */

/**
 * Normalise un texte pour améliorer le matching
 * - Convertit en minuscules
 * - Supprime les accents (normalisation Unicode)
 * - Nettoie les espaces multiples
 * - Enlève la ponctuation superflue (garde les caractères essentiels)
 */
export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD") // Décompose les caractères accentués
    .replace(/[\u0300-\u036f]/g, "") // Supprime les accents
    .replace(/[^\w\s]/g, " ") // Remplace la ponctuation par des espaces
    .replace(/\s+/g, " ") // Remplace les espaces multiples par un seul
    .trim()
}

/**
 * Tokenise un texte en mots nettoyés
 * Retourne un tableau de mots normalisés
 */
export function tokenize(text: string): string[] {
  const normalized = normalizeText(text)
  return normalized
    .split(/\s+/)
    .filter((word) => word.length > 0)
}

/**
 * Calcule la distance de Levenshtein entre deux chaînes
 * Utilisée pour le fuzzy matching
 */
function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = []
  const lenA = a.length
  const lenB = b.length

  if (lenA === 0) return lenB
  if (lenB === 0) return lenA

  // Initialiser la première ligne et colonne
  for (let i = 0; i <= lenB; i++) {
    matrix[i] = [i]
  }
  for (let j = 0; j <= lenA; j++) {
    matrix[0][j] = j
  }

  // Remplir la matrice
  for (let i = 1; i <= lenB; i++) {
    for (let j = 1; j <= lenA; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1]
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1, // insertion
          matrix[i - 1][j] + 1 // deletion
        )
      }
    }
  }

  return matrix[lenB][lenA]
}

/**
 * Calcule un score de similarité entre deux chaînes (0-1)
 * Utilise la distance de Levenshtein normalisée
 */
export function levenshteinSimilarity(a: string, b: string): number {
  const distance = levenshteinDistance(a, b)
  const maxLen = Math.max(a.length, b.length)
  if (maxLen === 0) return 1
  return 1 - distance / maxLen
}

/**
 * Calcule un score basé sur les mots communs
 * Retourne un score entre 0 et 1
 */
function commonWordsScore(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0

  const setA = new Set(a)
  const setB = new Set(b)
  let common = 0

  for (const word of setA) {
    if (setB.has(word)) {
      common++
    }
  }

  const totalUnique = new Set([...a, ...b]).size
  return totalUnique > 0 ? common / totalUnique : 0
}

/**
 * Calcule un score de similarité avancé entre deux textes
 * Combine plusieurs méthodes pour un matching robuste
 * 
 * @param text1 Premier texte
 * @param text2 Deuxième texte
 * @returns Score entre 0 et 1 (1 = identique, 0 = complètement différent)
 */
export function fuzzyScore(text1: string, text2: string): number {
  const normalized1 = normalizeText(text1)
  const normalized2 = normalizeText(text2)

  // Si identiques après normalisation
  if (normalized1 === normalized2) return 1

  // Score Levenshtein (pour fautes de frappe)
  const levenshtein = levenshteinSimilarity(normalized1, normalized2)

  // Score mots communs (pour ordre différent, mots manquants)
  const tokens1 = tokenize(text1)
  const tokens2 = tokenize(text2)
  const commonWords = commonWordsScore(tokens1, tokens2)

  // Score de sous-chaîne (si un texte contient l'autre)
  const substringScore = normalized1.includes(normalized2) || normalized2.includes(normalized1)
    ? 0.7
    : 0

  // Combinaison pondérée
  const combinedScore = 
    levenshtein * 0.4 +      // 40% poids sur Levenshtein
    commonWords * 0.4 +       // 40% poids sur mots communs
    substringScore * 0.2      // 20% poids sur sous-chaîne

  return Math.min(combinedScore, 1)
}

/**
 * Détecte la langue d'un texte (simple, basé sur mots fréquents)
 * Retourne "fr", "en", ou "other"
 */
export function detectLanguage(text: string): "fr" | "en" | "other" {
  const normalized = normalizeText(text)
  const tokens = tokenize(normalized)

  // Mots fréquents français
  const frenchWords = [
    "comment", "pourquoi", "quand", "ou", "qui", "quoi", "comment",
    "attestation", "inscription", "releve", "notes", "scolarite",
    "etudiant", "enseignant", "filiere", "annee", "semestre",
    "merci", "bonjour", "bonsoir", "salut", "aider", "besoin",
    "urgence", "rapide", "vite", "probleme", "erreur"
  ]

  // Mots fréquents anglais
  const englishWords = [
    "how", "why", "when", "where", "who", "what", "help",
    "attestation", "enrollment", "transcript", "grades", "student",
    "teacher", "major", "year", "semester", "thanks", "hello",
    "hi", "help", "need", "urgent", "quick", "problem", "error"
  ]

  let frenchCount = 0
  let englishCount = 0

  for (const token of tokens) {
    if (frenchWords.includes(token)) {
      frenchCount++
    }
    if (englishWords.includes(token)) {
      englishCount++
    }
  }

  if (frenchCount > englishCount && frenchCount > 0) {
    return "fr"
  }
  if (englishCount > frenchCount && englishCount > 0) {
    return "en"
  }

  return "other"
}

/**
 * Reformule une question pour améliorer la compréhension
 * Utilise la normalisation pour créer une version "propre"
 * 
 * @param question Question originale (peut contenir des fautes)
 * @returns Question reformulée (si nécessaire) ou null si déjà propre
 */
export function reformulateQuestion(_question: string): string | null {
  // Cette fonction peut être utilisée pour reformuler des questions avec beaucoup de fautes
  // Pour l'instant, on retourne null (pas de reformulation automatique)
  // L'IA peut décider de reformuler dans sa réponse
  // 
  // Si besoin d'implémenter :
  // const normalized = normalizeText(question)
  // const original = question.trim()
  // const similarity = levenshteinSimilarity(normalizeText(original), normalized)
  // if (similarity < 0.7) { ... }

  return null
}

/**
 * Nettoie et prépare une question pour le traitement
 * Combine normalisation et détection de langue
 */
export function prepareQuestion(question: string): {
  normalized: string
  tokens: string[]
  language: "fr" | "en" | "other"
} {
  const normalized = normalizeText(question)
  const tokens = tokenize(question)
  const language = detectLanguage(question)

  return {
    normalized,
    tokens,
    language,
  }
}

