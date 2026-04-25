/**
 * Enhanced Fallback System
 *
 * Hybrid scoring with multiple confidence thresholds
 * Better ambiguity detection and clarifying questions
 */

import { normalizeText, tokenize } from './text-utils'
import type { FAQEntry } from './ai-assistant-enhanced'

export interface HybridMatchResult {
  entry: FAQEntry | null
  score: number
  confidence: 'high' | 'medium' | 'low' | 'very_low'
  methods: {
    exact: number
    fuzzy: number
    keyword: number
    semantic: number
  }
  ambiguity: number // 0-1, higher = more ambiguous
  clarifyingQuestion?: string
}

/**
 * Confidence thresholds
 */
const CONFIDENCE_THRESHOLDS = {
  HIGH: 0.7,
  MEDIUM: 0.5,
  LOW: 0.3,
  VERY_LOW: 0.1,
}

/**
 * Calculate hybrid match score using multiple methods
 */
export function calculateHybridScore(
  question: string,
  entry: FAQEntry
): HybridMatchResult['methods'] {
  const normalized = normalizeText(question)
  const questionTokens = tokenize(normalized)
  // FAQEntry doesn't have a 'question' field, use patterns instead
  const entryText = `${entry.patterns.join(' ')} ${entry.answer}`.toLowerCase()

  // 1. Exact match score
  let exactScore = 0
  for (const pattern of entry.patterns) {
    const normalizedPattern = normalizeText(pattern)
    if (normalized.includes(normalizedPattern) || normalizedPattern.includes(normalized)) {
      exactScore = Math.max(exactScore, 0.9)
    }
  }

  // 2. Fuzzy match score (Levenshtein-like)
  let fuzzyScore = 0
  for (const pattern of entry.patterns) {
    const normalizedPattern = normalizeText(pattern)
    const similarity = calculateSimilarity(normalized, normalizedPattern)
    fuzzyScore = Math.max(fuzzyScore, similarity)
  }

  // 3. Keyword match score
  let keywordScore = 0
  const entryKeywords = tokenize(entryText)
  const commonKeywords = questionTokens.filter(token =>
    entryKeywords.some(ek => ek === token || ek.includes(token) || token.includes(ek))
  )
  keywordScore = commonKeywords.length / Math.max(questionTokens.length, entryKeywords.length)

  // 4. Semantic match score (based on category and priority)
  let semanticScore = 0
  if (entry.category) {
    // Boost score if category matches common categories
    const categoryKeywords: Record<string, string[]> = {
      attestations: ['attestation', 'certificat', 'document'],
      inscriptions: ['inscription', 'reinscription', 'dossier'],
      absences: ['absence', 'justificatif', 'excuse'],
      notes: ['note', 'releve', 'moyenne', 'bulletin'],
    }

    const categoryKey = entry.category.toLowerCase()
    if (categoryKeywords[categoryKey]) {
      const hasCategoryKeyword = categoryKeywords[categoryKey].some(kw => normalized.includes(kw))
      if (hasCategoryKeyword) {
        semanticScore = 0.6
      }
    }
  }

  // Priority boost
  const priorityBoost = (entry.priority || 1) / 10
  semanticScore = Math.min(1, semanticScore + priorityBoost)

  return {
    exact: exactScore,
    fuzzy: fuzzyScore,
    keyword: keywordScore,
    semantic: semanticScore,
  }
}

/**
 * Calculate similarity between two strings (simple Jaccard + Levenshtein hybrid)
 */
function calculateSimilarity(str1: string, str2: string): number {
  if (str1 === str2) return 1.0

  const tokens1 = tokenize(str1)
  const tokens2 = tokenize(str2)

  // Jaccard similarity
  const intersection = tokens1.filter(t => tokens2.includes(t)).length
  const union = new Set([...tokens1, ...tokens2]).size
  const jaccard = union > 0 ? intersection / union : 0

  // Simple Levenshtein-like (character level)
  const maxLen = Math.max(str1.length, str2.length)
  if (maxLen === 0) return 1.0

  let matches = 0
  const minLen = Math.min(str1.length, str2.length)
  for (let i = 0; i < minLen; i++) {
    if (str1[i] === str2[i]) matches++
  }

  const charSimilarity = matches / maxLen

  // Combine both
  return jaccard * 0.6 + charSimilarity * 0.4
}

/**
 * Calculate ambiguity score
 * Higher = more ambiguous (multiple good matches)
 */
function calculateAmbiguity(topMatches: Array<{ entry: FAQEntry; score: number }>): number {
  if (topMatches.length <= 1) return 0

  const topScore = topMatches[0]?.score || 0
  const secondScore = topMatches[1]?.score || 0

  // If top two are very close, high ambiguity
  if (topScore > 0 && secondScore > 0) {
    const ratio = secondScore / topScore
    if (ratio > 0.8) return 0.9 // Very ambiguous
    if (ratio > 0.6) return 0.6 // Somewhat ambiguous
  }

  return 0
}

/**
 * Generate clarifying question when ambiguity is high
 */
function generateClarifyingQuestion(
  question: string,
  topMatches: Array<{ entry: FAQEntry; score: number }>
): string | undefined {
  if (topMatches.length < 2) return undefined

  const categories = topMatches
    .slice(0, 3)
    .map(m => m.entry.category)
    .filter((c, i, arr) => arr.indexOf(c) === i) // Unique

  if (categories.length >= 2) {
    return `Voulez-vous des informations sur : ${categories.join(', ')} ?`
  }

  const keywords = topMatches
    .slice(0, 2)
    .flatMap(m => m.entry.patterns.slice(0, 2))
    .filter((p, i, arr) => arr.indexOf(p) === i) // Unique

  if (keywords.length >= 2) {
    return `Parlez-vous de : ${keywords.join(' ou ')} ?`
  }

  return undefined
}

/**
 * Find best FAQ match with hybrid scoring
 */
export function findBestFaqMatchHybrid(
  question: string,
  entries: FAQEntry[],
  userType: 'student' | 'teacher' | 'staff' | 'admin' = 'student'
): HybridMatchResult {
  const normalized = normalizeText(question)

  // Filter entries by user type
  const relevantEntries = entries.filter(entry => entry.role === userType || entry.role === 'both')

  if (relevantEntries.length === 0) {
    return {
      entry: null,
      score: 0,
      confidence: 'very_low',
      methods: { exact: 0, fuzzy: 0, keyword: 0, semantic: 0 },
      ambiguity: 1,
    }
  }

  // Calculate scores for all entries
  const scoredEntries = relevantEntries.map(entry => {
    const methods = calculateHybridScore(question, entry)

    // Weighted combination
    const finalScore =
      methods.exact * 0.4 + // Exact matches are most important
      methods.fuzzy * 0.3 + // Fuzzy matches are important
      methods.keyword * 0.2 + // Keywords help
      methods.semantic * 0.1 // Semantic helps but less weight

    return {
      entry,
      score: finalScore,
      methods,
    }
  })

  // Sort by score descending
  scoredEntries.sort((a, b) => b.score - a.score)

  const topMatch = scoredEntries[0]
  const topMatches = scoredEntries.slice(0, 3)

  if (!topMatch || topMatch.score < CONFIDENCE_THRESHOLDS.VERY_LOW) {
    return {
      entry: null,
      score: 0,
      confidence: 'very_low',
      methods: { exact: 0, fuzzy: 0, keyword: 0, semantic: 0 },
      ambiguity: 1,
    }
  }

  // Determine confidence
  let confidence: HybridMatchResult['confidence']
  if (topMatch.score >= CONFIDENCE_THRESHOLDS.HIGH) {
    confidence = 'high'
  } else if (topMatch.score >= CONFIDENCE_THRESHOLDS.MEDIUM) {
    confidence = 'medium'
  } else if (topMatch.score >= CONFIDENCE_THRESHOLDS.LOW) {
    confidence = 'low'
  } else {
    confidence = 'very_low'
  }

  // Calculate ambiguity
  const ambiguity = calculateAmbiguity(topMatches)

  // Generate clarifying question if ambiguous
  const clarifyingQuestion =
    ambiguity > 0.5 && confidence !== 'high'
      ? generateClarifyingQuestion(question, topMatches)
      : undefined

  return {
    entry: topMatch.entry,
    score: topMatch.score,
    confidence,
    methods: topMatch.methods,
    ambiguity,
    clarifyingQuestion,
  }
}

/**
 * Deduplicate and diversify results
 */
export function deduplicateAndDiversify(
  results: Array<{ entry: FAQEntry; score: number }>,
  maxResults: number = 5
): Array<{ entry: FAQEntry; score: number }> {
  const seen = new Set<string>()
  const diversified: Array<{ entry: FAQEntry; score: number }> = []

  for (const result of results) {
    const key = `${result.entry.category}-${result.entry.patterns[0] || 'unknown'}`
    if (!seen.has(key)) {
      seen.add(key)
      diversified.push(result)

      // Also mark similar entries as seen
      result.entry.patterns.forEach(pattern => {
        seen.add(`${result.entry.category}-${pattern}`)
      })

      if (diversified.length >= maxResults) break
    }
  }

  return diversified
}
