/**
 * Text-to-Speech Utilities
 *
 * Robust TTS service with natural voice selection, chunking, and error handling
 */

export interface TTSOptions {
  lang?: string
  pitch?: number
  rate?: number
  volume?: number
  voice?: SpeechSynthesisVoice
}

/**
 * Unlock audio context and speech synthesis
 * MUST be called during user gesture (click) to allow autoplay later
 */
export async function unlockAudio(): Promise<void> {
  if (typeof window === 'undefined') return

  const isDev = process.env.NODE_ENV === 'development'

  try {
    // 1. Unlock AudioContext with silent buffer
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      if (audioContext.state === 'suspended') {
        await audioContext.resume()
      }
      // Play silent buffer to unlock
      const buffer = audioContext.createBuffer(
        1,
        audioContext.sampleRate * 0.05,
        audioContext.sampleRate
      ) // 50ms
      const source = audioContext.createBufferSource()
      source.buffer = buffer
      source.connect(audioContext.destination)
      source.start(0)
      source.stop(audioContext.currentTime + 0.05)

      if (isDev) {
        console.log('[unlockAudio] AudioContext unlocked')
      }
    } catch (audioError) {
      if (isDev) {
        console.warn('[unlockAudio] AudioContext unlock failed (non-critical):', audioError)
      }
    }

    // 2. Unlock speechSynthesis with silent utterance
    // CRITICAL: Wait for onstart to ensure it actually works
    try {
      if ('speechSynthesis' in window) {
        speechSynthesis.cancel()

        // Wait a bit for cancel to complete
        await new Promise(resolve => setTimeout(resolve, 50))

        const unlockUtterance = new SpeechSynthesisUtterance(' ')
        unlockUtterance.volume = 0
        unlockUtterance.rate = 10 // Very fast to finish quickly

        // CRITICAL: Wait for onstart to verify SpeechSynthesis is not blocked
        let unlockStarted = false
        unlockUtterance.onstart = () => {
          unlockStarted = true
          if (isDev) {
            console.log('[unlockAudio] speechSynthesis unlock utterance started')
          }
        }

        unlockUtterance.onerror = error => {
          if (isDev) {
            console.warn('[unlockAudio] Unlock utterance error:', error.error)
          }
        }

        speechSynthesis.speak(unlockUtterance)

        // Wait for onstart to fire (max 500ms)
        const startTime = Date.now()
        while (!unlockStarted && Date.now() - startTime < 500) {
          await new Promise(resolve => setTimeout(resolve, 50))
        }

        // Wait a bit more for it to finish
        await new Promise(resolve => setTimeout(resolve, 100))

        if (isDev) {
          console.log('[unlockAudio] speechSynthesis unlocked', {
            started: unlockStarted,
            speaking: speechSynthesis.speaking,
            pending: speechSynthesis.pending,
          })
        }

        // If unlock didn't start, SpeechSynthesis might be blocked
        if (!unlockStarted && isDev) {
          console.warn(
            '[unlockAudio] ⚠️ Unlock utterance did not start - SpeechSynthesis may be blocked'
          )
        }
      }
    } catch (speechError) {
      if (isDev) {
        console.warn('[unlockAudio] speechSynthesis unlock failed (non-critical):', speechError)
      }
    }

    if (isDev) {
      // Log user activation status if available
      const userActivation = (navigator as any).userActivation
      if (userActivation) {
        console.log('[unlockAudio] User activation:', {
          hasBeenActive: userActivation.hasBeenActive,
          isActive: userActivation.isActive,
        })
      }
    }
  } catch (error) {
    if (isDev) {
      console.error('[unlockAudio] Error:', error)
    }
  }
}

export interface TTSController {
  speak: (text: string, options?: TTSOptions) => Promise<void>
  stop: () => void
  pause: () => void
  resume: () => void
  isSupported: () => boolean
  isSpeaking: () => boolean
  isPaused: () => boolean
  getVoices: () => SpeechSynthesisVoice[]
  getFrenchVoices: () => SpeechSynthesisVoice[]
  initVoices: () => Promise<void>
  pickBestVoice: (preferredLangs?: string[]) => SpeechSynthesisVoice | null
}

// Sanitize text for TTS
export function sanitizeForTTS(text: string): string {
  if (!text) return ''

  // CRITICAL: If text contains "timestamp" or looks like JSON, that's a bug
  // Log error and return original text (don't try to fix it here - fix the parser)
  if (text.includes('timestamp') || (text.includes('{') && text.includes('}'))) {
    const isDev = typeof process !== 'undefined' && process.env?.NODE_ENV === 'development'
    if (isDev) {
      console.error(
        '[sanitizeForTTS] BUG: Received JSON-like text! This should be fixed in parser.',
        {
          textPreview: text.substring(0, 200),
          containsTimestamp: text.includes('timestamp'),
          containsBraces: text.includes('{') && text.includes('}'),
        }
      )
    }
    // Try to extract just the answer part if it looks like JSON
    try {
      const parsed = JSON.parse(text)
      if (parsed?.data?.answer) {
        text = String(parsed.data.answer)
      } else if (parsed?.answer) {
        text = String(parsed.answer)
      }
      // If we couldn't extract, return original (better than empty)
    } catch (e) {
      // Not valid JSON, continue with original text
    }
  }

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
    // Remove markdown artifacts
    // Remove code blocks
    .replace(/```[\s\S]*?```/g, '')
    // Remove inline code
    .replace(/`[^`]+`/g, '')
    // Remove bold/italic markdown
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    // Remove links
    .replace(/\[([^\]]+)\]\([^\)]+\)/g, '$1')
    // Remove headers
    .replace(/^#{1,6}\s+/gm, '')
    // Remove list markers
    .replace(/^[\*\-\+]\s+/gm, '')
    .replace(/^\d+\.\s+/gm, '')

  // Remove repeated consecutive phrases (common with streaming)
  const sentences = cleaned.split(/([.!?;]\s+)/)
  const seen = new Set<string>()
  const unique: string[] = []

  for (let i = 0; i < sentences.length; i++) {
    const sentence = sentences[i].trim().toLowerCase()
    if (sentence && !seen.has(sentence)) {
      seen.add(sentence)
      unique.push(sentences[i])
    } else if (!sentence) {
      unique.push(sentences[i])
    }
  }

  cleaned = unique.join('')

  // CRITICAL: Do NOT remove valid text that might contain JSON-like patterns
  // Only remove actual JSON artifacts if they're clearly separate from the answer
  // Don't use aggressive regex that might remove valid content

  // Collapse multiple spaces/newlines
  cleaned = cleaned.replace(/\s+/g, ' ').replace(/\n+/g, '\n').trim()

  return cleaned
}

// Split text into chunks by sentence boundaries
export function chunkTextForTTS(text: string, maxChunkLength: number = 200): string[] {
  const sanitized = sanitizeForTTS(text)
  if (!sanitized) return []

  // Split by sentence boundaries
  const sentences = sanitized.split(/([.!?;]\s+)/)
  const chunks: string[] = []
  let currentChunk = ''

  for (let i = 0; i < sentences.length; i += 2) {
    const sentence = sentences[i] + (sentences[i + 1] || '')
    const trimmed = sentence.trim()

    if (!trimmed) continue

    // If adding this sentence would exceed max length, start new chunk
    if (currentChunk && currentChunk.length + trimmed.length > maxChunkLength) {
      chunks.push(currentChunk.trim())
      currentChunk = trimmed
    } else {
      currentChunk += (currentChunk ? ' ' : '') + trimmed
    }
  }

  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim())
  }

  return chunks.length > 0 ? chunks : [sanitized]
}

class WebSpeechTTS implements TTSController {
  private currentUtterance: SpeechSynthesisUtterance | null = null
  private isUserCanceled = false
  private voicesLoaded = false
  private voicesLoadPromise: Promise<void> | null = null
  private bestVoice: SpeechSynthesisVoice | null = null
  private defaultOptions: Required<Omit<TTSOptions, 'voice'>> = {
    lang: 'fr-FR',
    pitch: 0.98, // Softer, warmer pitch for charming, professional, human-like voice
    rate: 0.85, // Slower for very natural, soft, professional, charming speech
    volume: 0.92, // Softer volume for gentle, professional presence
  }

  constructor() {
    if (this.isSupported()) {
      this.initVoices()
    }
  }

  isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window
  }

  isSpeaking(): boolean {
    return this.isSupported() && speechSynthesis.speaking && !this.isUserCanceled
  }

  isPaused(): boolean {
    return this.isSupported() && speechSynthesis.paused
  }

  getVoices(): SpeechSynthesisVoice[] {
    if (!this.isSupported()) return []
    return speechSynthesis.getVoices()
  }

  getFrenchVoices(): SpeechSynthesisVoice[] {
    return this.getVoices().filter(
      voice =>
        voice.lang.startsWith('fr') ||
        voice.lang.includes('French') ||
        voice.name.toLowerCase().includes('french')
    )
  }

  /**
   * Initialize voices - wait for them to load
   */
  async initVoices(): Promise<void> {
    if (this.voicesLoaded) return
    if (this.voicesLoadPromise) return this.voicesLoadPromise

    this.voicesLoadPromise = new Promise(resolve => {
      const voices = this.getVoices()

      if (voices.length > 0) {
        this.voicesLoaded = true
        this.bestVoice = this.pickBestVoice(['fr-FR', 'fr'])
        resolve()
        return
      }

      // Wait for voices to load
      const timeout = setTimeout(() => {
        this.voicesLoaded = true
        this.bestVoice = this.pickBestVoice(['fr-FR', 'fr'])
        resolve()
      }, 1500)

      const onVoicesChanged = () => {
        const loadedVoices = this.getVoices()
        if (loadedVoices.length > 0) {
          clearTimeout(timeout)
          speechSynthesis.removeEventListener('voiceschanged', onVoicesChanged)
          this.voicesLoaded = true
          this.bestVoice = this.pickBestVoice(['fr-FR', 'fr'])
          resolve()
        }
      }

      speechSynthesis.addEventListener('voiceschanged', onVoicesChanged)
    })

    return this.voicesLoadPromise
  }

  /**
   * Pick the best voice based on heuristics
   */
  pickBestVoice(preferredLangs: string[] = ['fr-FR', 'fr']): SpeechSynthesisVoice | null {
    const voices = this.getVoices()
    if (voices.length === 0) return null

    // Priority keywords for natural, soft, professional, charming voices
    // Prioritize female, warm, gentle voices for professional and charming sound
    const priorityKeywords = [
      'Google',
      'Microsoft',
      'Natural',
      'Neural',
      'Premium',
      'Enhanced',
      'Siri',
      'Voice',
      'AI',
      'WaveNet',
      'Azure',
      'Amazon',
      'Polly',
      'Human',
      'Real',
      'Female',
      'Woman',
      'Femme',
      'Soft',
      'Gentle',
      'Warm',
      'Charming',
      'Professional',
      'Elegant',
      'Melodic',
      'Smooth',
      'Calm',
      'Pleasant',
      'Friendly',
      'Kind',
    ]
    const deprioritizeKeywords = [
      'eSpeak',
      'robot',
      'compact',
      'system',
      'synthesizer',
      'male',
      'homme',
      'harsh',
      'mechanical',
      'robotic',
    ]

    // Score voices
    const scoredVoices = voices.map(voice => {
      let score = 0
      const nameLower = voice.name.toLowerCase()
      const langLower = voice.lang.toLowerCase()

      // Language match
      for (const lang of preferredLangs) {
        if (langLower.startsWith(lang.toLowerCase())) {
          score += 100
          break
        }
      }

      // Priority keywords
      for (const keyword of priorityKeywords) {
        if (nameLower.includes(keyword.toLowerCase())) {
          score += 50
        }
      }

      // Extra bonus for soft/feminine/charming voices (preferred for gentle, professional assistant)
      if (
        nameLower.includes('female') ||
        nameLower.includes('femme') ||
        nameLower.includes('woman') ||
        nameLower.includes('soft') ||
        nameLower.includes('gentle') ||
        nameLower.includes('warm') ||
        nameLower.includes('charming') ||
        nameLower.includes('elegant') ||
        nameLower.includes('melodic') ||
        nameLower.includes('smooth') ||
        nameLower.includes('calm') ||
        nameLower.includes('pleasant')
      ) {
        score += 50 // Higher bonus for soft, charming voices
      }

      // Deprioritize
      for (const keyword of deprioritizeKeywords) {
        if (nameLower.includes(keyword.toLowerCase())) {
          score -= 30
        }
      }

      // Prefer local service (usually better quality)
      if (voice.localService) {
        score += 20
      }

      // Prefer default
      if (voice.default) {
        score += 10
      }

      return { voice, score }
    })

    // Sort by score
    scoredVoices.sort((a, b) => b.score - a.score)

    // Return best voice that matches preferred language, or best overall
    for (const { voice } of scoredVoices) {
      const langLower = voice.lang.toLowerCase()
      for (const lang of preferredLangs) {
        if (langLower.startsWith(lang.toLowerCase())) {
          return voice
        }
      }
    }

    // Fallback to highest scored voice
    return scoredVoices[0]?.voice || voices[0] || null
  }

  /**
   * Speak text with natural chunking
   * Includes retry strategy with fallback voices
   */
  async speak(text: string, options: TTSOptions = {}): Promise<void> {
    const isDev = process.env.NODE_ENV === 'development'
    if (!this.isSupported()) {
      if (isDev) console.warn('[TTS] TTS not supported')
      return
    }

    if (isDev) {
      console.log('[TTS] speak() called', {
        textLength: text.length,
        textPreview: text.substring(0, 50),
      })
    }

    // Ensure voices are loaded (CRITICAL: wait for voices before speaking)
    try {
      await this.initVoices()
    } catch (error) {
      if (isDev) console.warn('[TTS] Failed to init voices, continuing anyway:', error)
    }

    // CRITICAL: Cancel any current speech before starting new one
    // This prevents overlap and ensures clean speech
    if (this.isSupported()) {
      try {
        speechSynthesis.cancel()
      } catch (error) {
        // Ignore cancel errors
      }
    }

    // Stop any current speech (user wants new speech)
    // CRITICAL: Reset isUserCanceled BEFORE calling stop, then reset again after
    // This prevents stop() from blocking the new speech
    this.isUserCanceled = false
    this.stop()
    this.isUserCanceled = false // Reset again after stop to ensure new speech can proceed

    const sanitized = sanitizeForTTS(text)
    if (isDev) {
      console.log('[TTS] Text sanitized', {
        originalLength: text.length,
        sanitizedLength: sanitized.length,
        sanitizedPreview: sanitized.substring(0, 50),
      })
    }
    if (!sanitized.trim()) {
      if (isDev) {
        console.warn('[TTS] Sanitized text is empty, returning early')
      }
      return
    }

    const opts = { ...this.defaultOptions, ...options }
    const chunks = chunkTextForTTS(sanitized, 200)

    if (isDev) {
      console.log('[TTS] Text chunked', {
        chunksCount: chunks.length,
        chunksPreview: chunks.map(c => c.substring(0, 30)),
      })
    }

    if (chunks.length === 0) {
      if (isDev) {
        console.warn('[TTS] No chunks after chunking, returning early')
      }
      return
    }

    // Select voice
    let voice: SpeechSynthesisVoice | undefined = opts.voice
    if (!voice) {
      const bestVoice = this.bestVoice || this.pickBestVoice([opts.lang, 'fr-FR', 'fr'])
      voice = bestVoice || undefined
    }

    // SIMPLIFIED: Only one strategy - use best voice, all chunks
    // No retries to avoid conflicts and interruptions
    const retryStrategies = [
      { voice, chunks: chunks }, // Single strategy: Best voice, all chunks
    ]

    for (let retryIndex = 0; retryIndex < retryStrategies.length; retryIndex++) {
      const strategy = retryStrategies[retryIndex]
      const isDev = process.env.NODE_ENV === 'development'

      if (isDev && retryIndex > 0) {
        console.log(`[TTS] Retry attempt ${retryIndex + 1}`, {
          voice: strategy.voice?.name || 'default',
          chunksCount: strategy.chunks.length,
        })
      }

      try {
        // Speak chunks sequentially
        let chunksSpoken = 0
        if (isDev) {
          console.log('[TTS] Starting to speak chunks', {
            strategyIndex: retryIndex,
            chunksCount: strategy.chunks.length,
          })
        }
        for (let i = 0; i < strategy.chunks.length; i++) {
          // Check if user canceled
          if (this.isUserCanceled) {
            this.isUserCanceled = false
            if (isDev) console.log('[TTS] User canceled, stopping')
            return
          }

          const chunk = strategy.chunks[i]
          if (!chunk.trim()) {
            if (isDev) console.log('[TTS] Chunk is empty, skipping', { chunkIndex: i })
            continue
          }

          if (isDev) {
            console.log('[TTS] Speaking chunk', {
              chunkIndex: i,
              chunkLength: chunk.length,
              chunkPreview: chunk.substring(0, 50),
            })
          }

          const chunkOptions: Required<Omit<TTSOptions, 'voice'>> & {
            voice?: SpeechSynthesisVoice
          } = {
            ...opts,
          }
          if (strategy.voice) {
            chunkOptions.voice = strategy.voice
          }

          // CRITICAL: speakChunk will throw if onstart never fires
          // This ensures we don't mark as successful if speech was blocked
          await this.speakChunk(chunk, chunkOptions)
          chunksSpoken++

          // NO pause between chunks - speak continuously for natural flow
          // The browser's speechSynthesis queue handles this automatically
          // Adding pauses causes lag and makes it feel robotic
        }

        // Success! All chunks spoken successfully
        if (isDev) {
          console.log(`[TTS] All ${chunksSpoken} chunks spoken successfully`)
        }
        return
      } catch (error) {
        // No retries - if it fails, just throw the error
        // This prevents lag and conflicts from multiple attempts
        if (isDev) {
          console.warn(`[TTS] Speech failed:`, error)
        }
        throw error
      }
    }
  }

  /**
   * Speak a single chunk
   * CRITICAL: Waits for onstart to ensure real speech, detects blocks/cancels
   */
  private speakChunk(
    text: string,
    options: Required<Omit<TTSOptions, 'voice'>> & { voice?: SpeechSynthesisVoice }
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      // Reset cancel flag
      this.isUserCanceled = false

      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = options.lang || 'fr-FR'
      utterance.pitch = options.pitch
      utterance.rate = options.rate
      utterance.volume = options.volume || 1.0 // Ensure volume is 1.0

      if (options.voice) {
        utterance.voice = options.voice
      }

      let resolved = false
      let started = false
      let actuallyStarted = false // Track if we ever actually started speaking
      let startTime: number | null = null
      let endTime: number | null = null
      const t0 = Date.now()
      let startTimeout: NodeJS.Timeout | null = null

      utterance.onend = () => {
        endTime = Date.now()
        const isDev = process.env.NODE_ENV === 'development'

        // CRITICAL: Log onend immediately to track what's happening
        if (isDev) {
          console.log('[TTS] onend fired', {
            started,
            resolved,
            textLength: text.length,
            totalTime: endTime - t0,
            speaking: speechSynthesis.speaking,
            pending: speechSynthesis.pending,
            startTime,
            endTime,
          })
        }

        if (!resolved) {
          // CRITICAL: Check if onstart fired - if not, TTS was blocked
          if (!started) {
            // onend without onstart = blocked/canceled instantly
            if (isDev) {
              console.error('[TTS] ❌ onend without onstart - TTS was blocked/canceled', {
                textLength: text.length,
                totalTime: endTime - t0,
                speaking: speechSynthesis.speaking,
                pending: speechSynthesis.pending,
                elapsed: endTime - t0,
              })
            }
            resolved = true
            // Clear timeout if it exists
            if (startTimeout) {
              clearTimeout(startTimeout)
              startTimeout = null
            }
            if (onstartCheckTimeout) {
              clearTimeout(onstartCheckTimeout)
            }
            this.currentUtterance = null
            reject(
              new Error(
                'TTS blocked: onstart never fired - SpeechSynthesis may be blocked by browser or tab is muted'
              )
            )
            return
          }

          // Check duration
          const duration = startTime && endTime ? endTime - startTime : 0
          if (duration < 200) {
            // Too short = canceled instantly
            if (isDev) {
              console.error('[TTS] ❌ Speech ended too quickly', {
                duration,
                textLength: text.length,
                started,
                startTime,
                endTime,
              })
            }
            resolved = true
            this.currentUtterance = null
            reject(
              new Error(`TTS canceled: duration ${duration}ms < 200ms - speech was interrupted`)
            )
            return
          }

          // Real success: onstart fired AND duration reasonable
          // CRITICAL: Triple-check that started is really true AND actuallyStarted is true
          if (!started || !actuallyStarted) {
            // This should never happen, but just in case
            if (isDev) {
              console.error('[TTS] ❌ BUG: onend fired but onstart never actually fired!', {
                started,
                actuallyStarted,
                duration,
                textLength: text.length,
                totalTime: endTime - t0,
                speaking: speechSynthesis.speaking,
                pending: speechSynthesis.pending,
              })
            }
            resolved = true
            if (startTimeout) {
              clearTimeout(startTimeout)
              startTimeout = null
            }
            if (onstartCheckTimeout) {
              clearTimeout(onstartCheckTimeout)
            }
            this.currentUtterance = null
            reject(
              new Error(
                'TTS blocked: onend fired but onstart never fired - SpeechSynthesis was blocked'
              )
            )
            return
          }

          if (isDev) {
            console.log('[TTS] ✅ Speech completed successfully', {
              duration,
              textLength: text.length,
              totalTime: endTime - t0,
              started,
              actuallyStarted,
              startTime,
              endTime,
              speaking: speechSynthesis.speaking,
              pending: speechSynthesis.pending,
            })
          }
          resolved = true
          // Clear timeout if it exists
          if (startTimeout) {
            clearTimeout(startTimeout)
            startTimeout = null
          }
          if (onstartCheckTimeout) {
            clearTimeout(onstartCheckTimeout)
          }
          this.currentUtterance = null
          resolve()
        } else {
          // Already resolved - log for debugging
          if (isDev) {
            console.warn('[TTS] onend fired but promise already resolved', {
              started,
              duration: startTime && endTime ? endTime - startTime : 0,
            })
          }
        }
      }

      utterance.onerror = error => {
        const isDev = process.env.NODE_ENV === 'development'

        // "interrupted" and "canceled" are NOT errors if user canceled
        if (error.error === 'interrupted' || error.error === 'canceled') {
          if (this.isUserCanceled) {
            // User intentionally stopped - resolve silently
            if (!resolved) {
              resolved = true
              this.currentUtterance = null
              this.isUserCanceled = false
              resolve()
            }
            return
          }
          // CRITICAL: If onstart already fired, speech started successfully
          // The interruption might be from a new speech starting (which is OK)
          // or from browser behavior, but if speech started, consider it a success
          if (started || actuallyStarted) {
            // Speech actually started - this is acceptable, resolve as success
            if (!resolved) {
              resolved = true
              if (startTimeout) {
                clearTimeout(startTimeout)
                startTimeout = null
              }
              if (onstartCheckTimeout) {
                clearTimeout(onstartCheckTimeout)
                onstartCheckTimeout = null
              }
              this.currentUtterance = null
              if (isDev) {
                console.log(
                  '[TTS] ✅ Speech started but was interrupted (acceptable - likely new speech starting)',
                  {
                    error: error.error,
                    textLength: text.length,
                    started,
                    actuallyStarted,
                  }
                )
              }
              resolve()
            }
            return
          }
          // CRITICAL: If onstart hasn't fired yet, wait a bit to see if it will
          // This handles race conditions where onerror fires before onstart
          // We'll let the timeout handle it if onstart never fires
          if (!resolved) {
            if (isDev) {
              console.warn(
                '[TTS] ⚠️ Interrupted/canceled before onstart - will wait for onstart or timeout',
                {
                  error: error.error,
                  started,
                  actuallyStarted,
                  textLength: text.length,
                }
              )
            }
            // Don't reject immediately - let the timeout or onstart handle it
            // This prevents premature rejection if onstart is about to fire
            return
          }
          return
        }

        // Real errors that we should handle
        const realErrors = [
          'audio-busy',
          'synthesis-failed',
          'language-unavailable',
          'synthesis-unavailable',
        ]
        if (realErrors.includes(error.error)) {
          if (isDev) {
            console.warn(`[TTS] Real error: ${error.error}`, error)
          }
          if (!resolved) {
            resolved = true
            this.currentUtterance = null
            reject(new Error(`TTS error: ${error.error}`))
          }
        } else {
          // Unknown error - reject
          if (isDev) {
            console.warn(`[TTS] Unknown error: ${error.error}`, error)
          }
          if (!resolved) {
            resolved = true
            this.currentUtterance = null
            reject(new Error(`TTS error: ${error.error}`))
          }
        }
      }

      this.currentUtterance = utterance

      // Log state before speaking
      const isDev = process.env.NODE_ENV === 'development'
      if (isDev) {
        console.log('[TTS] Starting speech', {
          speaking: speechSynthesis.speaking,
          pending: speechSynthesis.pending,
          textLength: text.length,
          voice: options.voice?.name || 'default',
          utteranceText: text.substring(0, 50),
        })
      }

      // CRITICAL: Track if onstart fires (real speech started)
      utterance.onstart = () => {
        // CRITICAL: Clear both timeouts immediately when onstart fires
        if (startTimeout) {
          clearTimeout(startTimeout)
          startTimeout = null
        }
        if (onstartCheckTimeout) {
          clearTimeout(onstartCheckTimeout)
          onstartCheckTimeout = null
        }
        started = true
        actuallyStarted = true // Mark that we actually started
        startTime = Date.now()
        const isDev = process.env.NODE_ENV === 'development'
        if (isDev) {
          console.log('[TTS] ✅ onstart fired - speech actually started', {
            delay: startTime - t0,
            textLength: text.length,
            voice: options.voice?.name || 'default',
            speaking: speechSynthesis.speaking,
            pending: speechSynthesis.pending,
          })
        }
      }

      // CRITICAL: Also track if onstart never fires (for debugging)
      // This will help us understand why speech doesn't work
      let onstartCheckTimeout: NodeJS.Timeout | null = null
      if (isDev) {
        onstartCheckTimeout = setTimeout(() => {
          if (!started && !resolved && !actuallyStarted) {
            console.warn('[TTS] ⚠️ onstart check: onstart has not fired yet', {
              elapsed: Date.now() - t0,
              speaking: speechSynthesis.speaking,
              pending: speechSynthesis.pending,
              textLength: text.length,
            })
          }
        }, 1000) // Check after 1000ms (increased from 500ms to match longer timeout)
      }

      try {
        // CRITICAL: Log before speaking to track timing
        if (isDev) {
          console.log('[TTS] About to call speechSynthesis.speak()', {
            textLength: text.length,
            textPreview: text.substring(0, 50),
            speaking: speechSynthesis.speaking,
            pending: speechSynthesis.pending,
            started,
          })
        }

        speechSynthesis.speak(utterance)

        // CRITICAL: Log immediately after speak() to see if it was queued
        if (isDev) {
          console.log('[TTS] speechSynthesis.speak() called', {
            speaking: speechSynthesis.speaking,
            pending: speechSynthesis.pending,
            elapsed: Date.now() - t0,
            started,
          })
        }

        // Clear the check timeout if onstart fires (unlikely at this point, but just in case)
        if (started && onstartCheckTimeout) {
          clearTimeout(onstartCheckTimeout)
        }

        // CRITICAL: Timeout if onstart doesn't fire within 1500ms
        // Increased timeout to 1500ms to give browsers more time, especially on slower systems
        // IMPORTANT: Double-check started and resolved inside the timeout to avoid race conditions
        startTimeout = setTimeout(() => {
          // CRITICAL: Double-check that started is still false and we haven't resolved
          // This prevents the timeout from firing if onstart fired just before the timeout
          if (!started && !resolved && !actuallyStarted) {
            resolved = true
            if (onstartCheckTimeout) {
              clearTimeout(onstartCheckTimeout)
              onstartCheckTimeout = null
            }
            this.currentUtterance = null
            speechSynthesis.cancel()
            // Reduced logging - use console.warn instead of console.error to reduce "issues"
            if (isDev) {
              console.warn('[TTS] Timeout: onstart never fired within 2000ms', {
                textLength: text.length,
                speaking: speechSynthesis.speaking,
                pending: speechSynthesis.pending,
              })
            }
            reject(
              new Error(
                'TTS blocked: onstart timeout (2000ms) - SpeechSynthesis may be blocked by browser or tab is muted'
              )
            )
          }
          // If onstart already fired, do nothing - speech is working
        }, 2000) // Increased to 2000ms for more reliable speech
      } catch (error) {
        if (!resolved) {
          resolved = true
          this.currentUtterance = null
          if (isDev) {
            console.error('[TTS] Failed to start speech synthesis', error)
          }
          reject(
            new Error(
              `TTS failed to start: ${error instanceof Error ? error.message : String(error)}`
            )
          )
        }
      }
    })
  }

  stop(): void {
    if (!this.isSupported()) return

    this.isUserCanceled = true

    if (this.currentUtterance) {
      try {
        speechSynthesis.cancel()
      } catch (error) {
        // Ignore cancel errors
      }
      this.currentUtterance = null
    }
  }

  pause(): void {
    if (this.isSupported() && speechSynthesis.speaking && !speechSynthesis.paused) {
      try {
        speechSynthesis.pause()
      } catch (error) {
        console.warn('Failed to pause speech', error)
      }
    }
  }

  resume(): void {
    if (this.isSupported() && speechSynthesis.paused) {
      try {
        speechSynthesis.resume()
      } catch (error) {
        console.warn('Failed to resume speech', error)
      }
    }
  }
}

// Singleton instance
let ttsInstance: TTSController | null = null

export function getTTSController(): TTSController {
  if (!ttsInstance) {
    ttsInstance = new WebSpeechTTS()
  }
  return ttsInstance
}
