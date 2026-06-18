/**
 * TTS API Route
 *
 * POST /api/tts - Generate speech audio from text using OpenAI TTS
 * Returns: audio/mpeg (MP3) or JSON error
 *
 * Runtime: Node.js (required for Buffer)
 */

export const runtime = 'nodejs'

import { type NextRequest } from 'next/server'
import { z } from 'zod'
import { createHash } from 'crypto'
import { openai } from '@/ai/openai'
import { getAuthToken, verifyToken } from '@/lib/auth'
import { AuthenticationError } from '@/lib/errors'
import { isAdmin } from '@/lib/admin-auth'
import { errorResponse } from '@/lib/api-response'
import { logger } from '@/lib/logger'
import { rateLimitMiddleware, createRateLimitHeaders } from '@/lib/rate-limit-unified'

import { promises as fs } from 'fs'
import { join } from 'path'

// In-memory cache for TTS audio (TTL: 1 year for disk cache)
interface CacheEntry {
  buffer: Buffer
  timestamp: number
}

interface InFlightRequest {
  promise: Promise<Buffer>
  timestamp: number
}

const ttsCache = new Map<string, CacheEntry>()
const inFlightRequests = new Map<string, InFlightRequest>()
const CACHE_TTL = 365 * 24 * 60 * 60 * 1000 // 1 year (disk cache)
const IN_FLIGHT_TTL = 30 * 1000 // 30 seconds max for in-flight

// Cache directory
const CACHE_DIR = join(process.cwd(), '.next', 'cache', 'tts')

// Ensure cache directory exists
async function ensureCacheDir() {
  try {
    await fs.mkdir(CACHE_DIR, { recursive: true })
  } catch (error) {
    // Ignore if already exists
  }
}

// Cleanup old in-flight requests periodically
setInterval(() => {
  const now = Date.now()
  for (const [key, entry] of inFlightRequests.entries()) {
    if (now - entry.timestamp > IN_FLIGHT_TTL) {
      inFlightRequests.delete(key)
    }
  }
}, 10000) // Cleanup every 10 seconds

// Initialize cache dir on module load
ensureCacheDir().catch(() => {})

// Validation schema
const ttsRequestSchema = z.object({
  text: z
    .string()
    .min(1, 'Le texte ne peut pas être vide')
    .max(800, 'Le texte est trop long (max 800 caractères)'),
  voice: z
    .enum(['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'])
    .optional()
    .default('shimmer'), // shimmer = soft, warm, charming, professional female voice
  speed: z.number().min(0.25).max(4.0).optional().default(0.85), // Slower for very natural, soft, professional speech
  format: z.enum(['mp3', 'wav']).optional().default('mp3'),
})

/**
 * Clean text: remove ALL emojis, special chars, normalize
 * Comprehensive emoji removal for natural speech
 */
function cleanTextForTTS(text: string): string {
  if (!text) return ''

  // Remove ALL emojis and special unicode (comprehensive ranges)
  let cleaned = text
    // Emojis - comprehensive ranges
    .replace(/[\u{1F300}-\u{1F9FF}]/gu, '') // Emojis (Misc Symbols and Pictographs)
    .replace(/[\u{1FA00}-\u{1FAFF}]/gu, '') // Extended emojis (Chess Symbols, Symbols and Pictographs Extended-A)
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
    // Remove any remaining non-printable or special unicode
    .replace(/[^\x20-\x7E\u00A0-\u024F\u1E00-\u1EFF\u0400-\u04FF\u0500-\u052F]/g, '') // Keep only printable chars, Latin, Cyrillic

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

async function requireStudentOrAdminAuth(): Promise<void> {
  const token = await getAuthToken()
  if (token) {
    try {
      const payload = verifyToken(token)
      if (payload.studentId) return
    } catch {
      // token étudiant invalide — tenter admin
    }
  }
  const admin = await isAdmin()
  if (admin) return
  throw new AuthenticationError('Non authentifié')
}

export async function POST(req: NextRequest) {
  try {
    // Étudiant ou admin (assistant IA mobile admin utilise l'API TTS serveur)
    await requireStudentOrAdminAuth()

    // Rate limiting (10 requests per minute for TTS)
    const rateLimitResult = await rateLimitMiddleware(req, undefined, {
      windowMs: 60 * 1000, // 1 minute
      max: 10, // 10 requests
    })

    if (!rateLimitResult.allowed) {
      const headers = createRateLimitHeaders(rateLimitResult)
      return errorResponse(
        'Trop de requêtes. Veuillez réessayer plus tard.',
        429,
        'RATE_LIMIT_EXCEEDED',
        undefined,
        headers
      )
    }

    const body = await req.json()

    // Log request payload
    logger.info('[TTS] Request received', {
      payload: {
        textLength: body.text?.length || 0,
        voice: body.voice || 'nova',
        speed: body.speed || 1.0,
      },
    })

    // Validate input
    const validationResult = ttsRequestSchema.safeParse(body)
    if (!validationResult.success) {
      const fields: Record<string, string[]> = {}
      validationResult.error.errors.forEach(err => {
        const path = err.path.join('.')
        if (!fields[path]) fields[path] = []
        fields[path].push(err.message)
      })
      logger.error('[TTS] Validation failed', { fields, body })
      return errorResponse('Validation échouée', 400, 'VALIDATION_ERROR', fields)
    }

    const { text, voice, speed, format } = validationResult.data

    // Clean text (remove emojis, markdown, etc.)
    const cleanedText = cleanTextForTTS(text)
    if (!cleanedText || cleanedText.length === 0) {
      logger.error('[TTS] Text is empty after cleaning', { originalLength: text.length })
      return errorResponse('Texte vide après nettoyage', 400, 'EMPTY_TEXT')
    }

    // Generate cache key from cleaned text + voice + speed + format (idempotence)
    const cacheKey = createHash('sha256')
      .update(`${cleanedText}:${voice}:${speed}:${format}`)
      .digest('hex')

    const startTime = Date.now()

    // Check in-flight requests first (dedupe)
    const inFlight = inFlightRequests.get(cacheKey)
    if (inFlight && Date.now() - inFlight.timestamp < IN_FLIGHT_TTL) {
      logger.info('[TTS] Dedupe in-flight request', {
        cacheKey: cacheKey.substring(0, 8),
      })
      const buffer = await inFlight.promise
      const duration = Date.now() - startTime
      logger.info('[TTS] In-flight request completed', { duration })
      return new Response(buffer as any, {
        status: 200,
        headers: {
          'Content-Type': format === 'wav' ? 'audio/wav' : 'audio/mpeg',
          'Content-Length': buffer.length.toString(),
          'Cache-Control': 'public, max-age=31536000, immutable',
          'X-TTS-Cache': 'IN_FLIGHT',
        },
      })
    }

    // Check memory cache
    const cachedEntry = ttsCache.get(cacheKey)
    if (cachedEntry && Date.now() - cachedEntry.timestamp < CACHE_TTL) {
      const duration = Date.now() - startTime
      logger.info('[TTS] Memory cache hit', {
        cacheKey: cacheKey.substring(0, 8),
        bytes: cachedEntry.buffer.length,
        duration,
      })
      return new Response(cachedEntry.buffer as any, {
        status: 200,
        headers: {
          'Content-Type': format === 'wav' ? 'audio/wav' : 'audio/mpeg',
          'Content-Length': cachedEntry.buffer.length.toString(),
          'Cache-Control': 'public, max-age=31536000, immutable',
          'X-TTS-Cache': 'HIT',
        },
      })
    }

    // Check disk cache
    const cacheFile = join(CACHE_DIR, `${cacheKey}.${format}`)
    try {
      const diskBuffer = await fs.readFile(cacheFile)
      const duration = Date.now() - startTime
      logger.info('[TTS] Disk cache hit', {
        cacheKey: cacheKey.substring(0, 8),
        bytes: diskBuffer.length,
        duration,
      })

      // Store in memory cache
      ttsCache.set(cacheKey, {
        buffer: diskBuffer,
        timestamp: Date.now(),
      })

      return new Response(diskBuffer as any, {
        status: 200,
        headers: {
          'Content-Type': format === 'wav' ? 'audio/wav' : 'audio/mpeg',
          'Content-Length': diskBuffer.length.toString(),
          'Cache-Control': 'public, max-age=31536000, immutable',
          'X-TTS-Cache': 'HIT',
        },
      })
    } catch (diskError) {
      // Disk cache miss - continue to generate
    }

    // CRITICAL: Check process.env.OPENAI_API_KEY directly to ensure server reads it
    // This ensures we read from .env.local correctly
    const keyPresent = !!process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim().length > 0
    logger.info('[TTS] Checking OpenAI API key', { keyPresent, textLength: cleanedText.length })

    // Check if OpenAI is available - FAIL FAST if key missing
    // Return 401 (not 500) for missing API key (authentication issue)
    if (!openai || !keyPresent) {
      logger.error('[TTS] OPENAI_API_KEY missing - cannot generate TTS', {
        keyPresent: false,
        openaiClientExists: !!openai,
        envKeyExists: !!process.env.OPENAI_API_KEY,
        status: 401,
        code: 'OPENAI_API_KEY_MISSING',
      })
      return errorResponse(
        'OPENAI_API_KEY missing',
        401, // Changed from 500 to 401 (authentication error)
        'OPENAI_API_KEY_MISSING'
      )
    }

    // Create in-flight promise for dedupe
    const generatePromise = (async (): Promise<Buffer> => {
      // Create AbortController for timeout (20 seconds)
      const abortController = new AbortController()
      const timeoutId = setTimeout(() => {
        abortController.abort()
      }, 20000) // 20 seconds timeout

      try {
        logger.info('[TTS] Calling OpenAI Audio Speech API', {
          textLength: cleanedText.length,
          voice,
          speed,
          format,
          cacheKey: cacheKey.substring(0, 8),
        })

        const response = await openai.audio.speech.create(
          {
            model: 'tts-1-hd', // Use tts-1-hd for higher quality, more realistic human-like voice
            voice: voice as 'alloy' | 'echo' | 'fable' | 'onyx' | 'nova' | 'shimmer',
            input: cleanedText, // Use cleaned text (emojis removed)
            speed: speed,
            response_format: format,
          },
          {
            signal: abortController.signal as any, // OpenAI SDK may not support AbortSignal directly
          }
        )

        clearTimeout(timeoutId)

        // Convert response to buffer
        const arrayBuffer = await response.arrayBuffer()
        const buffer = Buffer.from(arrayBuffer)

        // Store in memory cache
        ttsCache.set(cacheKey, {
          buffer,
          timestamp: Date.now(),
        })

        // Store in disk cache (async, don't wait)
        fs.writeFile(cacheFile, buffer).catch(() => {
          // Ignore disk write errors
        })

        const duration = Date.now() - startTime
        logger.info('[TTS] TTS success', {
          status: 200,
          bytes: buffer.length,
          duration,
          cacheKey: cacheKey.substring(0, 8),
        })

        return buffer
      } catch (timeoutError) {
        clearTimeout(timeoutId)
        if (abortController.signal.aborted) {
          logger.error('[TTS] OpenAI TTS API timeout', {
            status: 504,
            code: 'TIMEOUT',
            message: 'TTS request timeout after 20 seconds',
          })
          throw new Error('TTS_TIMEOUT')
        }
        throw timeoutError // Re-throw if not a timeout
      }
    })()

    // Store in-flight request
    inFlightRequests.set(cacheKey, {
      promise: generatePromise,
      timestamp: Date.now(),
    })

    try {
      const buffer = await generatePromise

      // Remove from in-flight
      inFlightRequests.delete(cacheKey)

      const duration = Date.now() - startTime
      logger.info('[TTS] TTS generated', {
        duration,
        bytes: buffer.length,
        cacheKey: cacheKey.substring(0, 8),
      })

      // Return audio
      return new Response(buffer as any, {
        status: 200,
        headers: {
          'Content-Type': format === 'wav' ? 'audio/wav' : 'audio/mpeg',
          'Content-Length': buffer.length.toString(),
          'Cache-Control': 'public, max-age=31536000, immutable',
          'X-TTS-Cache': 'MISS',
        },
      })
    } catch (generateError: any) {
      // Remove from in-flight on error
      inFlightRequests.delete(cacheKey)

      // Re-throw to outer catch
      const errorMessage =
        generateError instanceof Error ? generateError.message : String(generateError)
      const errorName = generateError instanceof Error ? generateError.name : 'UnknownError'
      const statusCode = generateError?.status || generateError?.response?.status || 500

      // Check for authentication errors (401)
      const isAuthError =
        statusCode === 401 ||
        errorMessage.includes('401') ||
        errorMessage.includes('unauthorized') ||
        errorMessage.includes('invalid_api_key') ||
        errorMessage.includes('Invalid API key')

      // Check for quota/rate limit errors (429)
      const isQuotaExceeded =
        statusCode === 429 ||
        errorMessage.includes('quota') ||
        errorMessage.includes('rate limit') ||
        errorMessage.includes('429') ||
        errorMessage.includes('insufficient_quota')

      // Check for server errors (500/503)
      const isServerError =
        statusCode === 500 ||
        statusCode === 503 ||
        errorMessage.includes('500') ||
        errorMessage.includes('503') ||
        errorMessage.includes('internal server error') ||
        errorMessage.includes('service unavailable')

      // Handle 401: Invalid API key
      if (isAuthError) {
        logger.error('[TTS] OpenAI authentication failed (401)', {
          status: 401,
          code: 'TTS_AUTH_ERROR',
          message: errorMessage,
        })

        return errorResponse(
          'Clé API OpenAI invalide ou permissions insuffisantes',
          401,
          'TTS_AUTH_ERROR'
        )
      }

      // Handle 429: Quota exceeded
      if (isQuotaExceeded) {
        const retryAfter = 10 // 10 seconds
        logger.error('[TTS] OpenAI quota exceeded (429)', {
          status: 429,
          code: 'TTS_QUOTA_EXCEEDED',
          message: errorMessage,
          retryAfter,
        })

        return errorResponse('Quota TTS dépassé', 429, 'TTS_QUOTA_EXCEEDED', undefined, {
          'Retry-After': retryAfter.toString(),
        })
      }

      // Handle 500/503: Server errors (retryable)
      if (isServerError) {
        const retryAfter = statusCode === 503 ? 5 : 2 // 5s for 503, 2s for 500
        logger.error('[TTS] OpenAI server error (500/503)', {
          status: statusCode,
          code: 'TTS_SERVER_ERROR',
          message: errorMessage,
          retryAfter,
        })

        return errorResponse(
          `Erreur serveur OpenAI (${statusCode}): ${errorMessage}`,
          statusCode,
          'TTS_SERVER_ERROR',
          undefined,
          { 'Retry-After': retryAfter.toString() }
        )
      }

      // Other errors
      logger.error('[TTS] OpenAI TTS API error', {
        status: statusCode,
        code: errorName,
        message: errorMessage,
      })

      // Return more specific error message
      return errorResponse(
        `Erreur lors de la génération audio: ${errorMessage}`,
        statusCode >= 400 && statusCode < 600 ? statusCode : 500,
        'TTS_GENERATION_ERROR'
      )
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Erreur serveur'
    const errorName = error instanceof Error ? error.name : 'UnknownError'

    logger.error('[TTS] Route error', {
      status: 500,
      error: errorName,
      message: errorMessage,
      details:
        error instanceof Error
          ? {
              stack: error.stack,
              cause: error.cause,
            }
          : String(error),
    })
    return errorResponse(errorMessage, 500)
  }
}
