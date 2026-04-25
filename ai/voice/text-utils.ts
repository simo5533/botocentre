/**
 * Text utilities for TTS
 * Extract short version for fast TTS
 */

/**
 * Extract first 1-2 sentences from text for TTS (faster, shorter)
 * Keeps UI text full, but TTS only speaks summary
 */
export function extractShortTextForTTS(text: string, maxSentences: number = 2): string {
  if (!text || !text.trim()) return ''

  // Remove ALL emojis first (comprehensive removal)
  let cleaned = text
    // Emojis - comprehensive ranges
    .replace(/[\u{1F300}-\u{1F9FF}]/gu, '') // Emojis (Misc Symbols and Pictographs)
    .replace(/[\u{1FA00}-\u{1FAFF}]/gu, '') // Extended emojis
    .replace(/[\u{1F600}-\u{1F64F}]/gu, '') // Emoticons
    .replace(/[\u{1F680}-\u{1F6FF}]/gu, '') // Transport and Map Symbols
    .replace(/[\u{1F700}-\u{1F77F}]/gu, '') // Alchemical Symbols
    .replace(/[\u{1F780}-\u{1F7FF}]/gu, '') // Geometric Shapes Extended
    .replace(/[\u{1F800}-\u{1F8FF}]/gu, '') // Supplemental Arrows-C
    .replace(/[\u{1F900}-\u{1F9FF}]/gu, '') // Supplemental Symbols and Pictographs
    .replace(/[\u{2600}-\u{26FF}]/gu, '') // Misc symbols (sun, moon, stars, etc.)
    .replace(/[\u{2700}-\u{27BF}]/gu, '') // Dingbats
    .replace(/[\u{FE00}-\u{FE0F}]/gu, '') // Variation Selectors (emoji modifiers)
    .replace(/[\u{200D}]/gu, '') // Zero Width Joiner (used in emoji sequences)
    .replace(/[\u{20E3}]/gu, '') // Combining Enclosing Keycap
    .replace(/[\u{1F1E0}-\u{1F1FF}]/gu, '') // Regional Indicator Symbols (flags)
    // Remove markdown, code blocks, etc.
    .replace(/```[\s\S]*?```/g, '') // Code blocks
    .replace(/`[^`]+`/g, '') // Inline code
    .replace(/\*\*([^*]+)\*\*/g, '$1') // Bold
    .replace(/\*([^*]+)\*/g, '$1') // Italic
    .replace(/#{1,6}\s+/g, '') // Headers
    .replace(/\[([^\]]+)\]\([^\)]+\)/g, '$1') // Links
    .trim()

  // CRITICAL: If cleaned is empty after removing emojis/markdown, return original text (first 200 chars)
  // This ensures TTS always has something to speak
  if (!cleaned || cleaned.length === 0) {
    // Fallback: use original text, just remove emojis but keep content
    cleaned = text
      .replace(
        /[\u{1F300}-\u{1F9FF}\u{1FA00}-\u{1FAFF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu,
        ''
      )
      .trim()
    if (!cleaned || cleaned.length === 0) {
      return '' // Truly empty, nothing to speak
    }
  }

  // Split by sentence endings
  const sentences = cleaned.match(/[^.!?]+[.!?]+/g) || [cleaned]

  // Take first 1-2 sentences, max 200 chars
  let short = sentences.slice(0, maxSentences).join(' ').trim()

  // If no sentences found (no punctuation), use first 200 chars of cleaned text
  if (!short || short.length === 0) {
    short = cleaned.substring(0, 200).trim()
  }

  // Limit to 200 chars for very fast TTS
  if (short.length > 200) {
    short = short.substring(0, 197) + '...'
  }

  return short || cleaned.substring(0, 200)
}

/**
 * Clean text for TTS: remove ALL emojis, special chars, normalize
 * Comprehensive emoji removal for natural speech
 */
export function cleanTextForTTS(text: string): string {
  if (!text) return ''

  // Remove ALL emojis and special unicode (comprehensive ranges)
  let cleaned = text
    // Emojis - comprehensive ranges
    .replace(/[\u{1F300}-\u{1F9FF}]/gu, '') // Emojis (Misc Symbols and Pictographs)
    .replace(/[\u{1FA00}-\u{1FAFF}]/gu, '') // Extended emojis
    .replace(/[\u{1F600}-\u{1F64F}]/gu, '') // Emoticons
    .replace(/[\u{1F680}-\u{1F6FF}]/gu, '') // Transport and Map Symbols
    .replace(/[\u{1F700}-\u{1F77F}]/gu, '') // Alchemical Symbols
    .replace(/[\u{1F780}-\u{1F7FF}]/gu, '') // Geometric Shapes Extended
    .replace(/[\u{1F800}-\u{1F8FF}]/gu, '') // Supplemental Arrows-C
    .replace(/[\u{1F900}-\u{1F9FF}]/gu, '') // Supplemental Symbols and Pictographs
    .replace(/[\u{2600}-\u{26FF}]/gu, '') // Misc symbols (sun, moon, stars, etc.)
    .replace(/[\u{2700}-\u{27BF}]/gu, '') // Dingbats
    .replace(/[\u{FE00}-\u{FE0F}]/gu, '') // Variation Selectors (emoji modifiers)
    .replace(/[\u{200D}]/gu, '') // Zero Width Joiner (used in emoji sequences)
    .replace(/[\u{20E3}]/gu, '') // Combining Enclosing Keycap
    .replace(/[\u{1F1E0}-\u{1F1FF}]/gu, '') // Regional Indicator Symbols (flags)

  // Remove markdown
  cleaned = cleaned
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`[^`]+`/g, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/#{1,6}\s+/g, '')
    .replace(/\[([^\]]+)\]\([^\)]+\)/g, '$1')

  // Normalize whitespace
  cleaned = cleaned.replace(/\s+/g, ' ').trim()

  return cleaned
}
