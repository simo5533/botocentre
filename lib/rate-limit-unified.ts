/**
 * Unified Rate Limiting System
 * 
 * Features:
 * - Redis-backed rate limiting (distributed, scalable)
 * - In-memory fallback (when Redis unavailable)
 * - IP + User ID based limiting
 * - Bot detection and abuse prevention
 * - Rate limit headers in responses
 */

import { LRUCache } from 'lru-cache'
import { ensureRedisInitialized, isRedisAvailable, getCached, setCached } from './redis'
import { logger } from './logger'
import { rateLimitConfig } from './security-config'
import type { NextRequest } from 'next/server'

/**
 * Rate limit result
 */
export interface RateLimitResult {
  allowed: boolean
  remaining: number
  reset: number // Unix timestamp when limit resets
  retryAfter?: number // Seconds to wait before retry
}

/**
 * Rate limit options
 */
export interface RateLimitOptions {
  windowMs: number // Time window in milliseconds
  max: number // Maximum requests per window
  identifier?: string // Custom identifier (default: IP or User ID)
  skipSuccessfulRequests?: boolean // Don't count successful requests
  skipFailedRequests?: boolean // Don't count failed requests
}

/**
 * In-memory cache fallback (when Redis unavailable)
 */
const inMemoryCache = new LRUCache<string, { count: number; reset: number }>({
  max: 10000,
  ttl: 60000, // 1 minute default
})

/**
 * Bot detection patterns
 */
const BOT_PATTERNS = {
  // Suspicious user agents
  suspiciousUserAgents: [
    /bot/i,
    /crawler/i,
    /spider/i,
    /scraper/i,
    /curl/i,
    /wget/i,
    /python/i,
    /go-http/i,
    /^$/i, // Empty user agent
  ],
  
  // Suspicious request patterns
  suspiciousPatterns: {
    // Too many requests from same IP in short time
    rapidRequests: {
      threshold: 50, // requests
      windowMs: 1000, // 1 second
    },
    // Too many failed requests
    failedRequests: {
      threshold: 10, // failed requests
      windowMs: 60000, // 1 minute
    },
  },
}

/**
 * Bot detection cache
 */
const botDetectionCache = new LRUCache<string, {
  requestCount: number
  failedCount: number
  lastRequest: number
  flagged: boolean
}>({
  max: 5000,
  ttl: 300000, // 5 minutes
})

/**
 * Generate Redis key for rate limiting
 */
function getRedisKey(identifier: string, windowMs: number): string {
  const window = Math.floor(Date.now() / windowMs)
  return `ratelimit:${identifier}:${window}`
}

/**
 * Generate Redis key for bot detection
 */
function getBotDetectionKey(identifier: string): string {
  return `bot:${identifier}`
}

/**
 * Check rate limit using Redis (if available) or in-memory fallback
 */
export async function checkRateLimitUnified(
  identifier: string,
  options: RateLimitOptions
): Promise<RateLimitResult> {
  const { windowMs, max } = options
  const now = Date.now()
  const reset = Math.ceil((now + windowMs) / windowMs) * windowMs

  await ensureRedisInitialized()

  // Try Redis first
  if (isRedisAvailable()) {
    try {
      const key = getRedisKey(identifier, windowMs)
      const cached = await getCached<{ count: number }>(key)
      
      const count = cached?.count || 0
      
      if (count >= max) {
        return {
          allowed: false,
          remaining: 0,
          reset,
          retryAfter: Math.ceil((reset - now) / 1000),
        }
      }

      // Increment count
      const newCount = count + 1
      await setCached(key, { count: newCount }, Math.ceil(windowMs / 1000))

      return {
        allowed: true,
        remaining: Math.max(0, max - newCount),
        reset,
      }
    } catch (error) {
      logger.warn('[rate-limit] Redis error, falling back to in-memory', { error })
      // Fall through to in-memory
    }
  }

  // In-memory fallback
  const key = `${identifier}:${Math.floor(now / windowMs)}`
  const cached = inMemoryCache.get(key)
  
  const count = cached?.count || 0
  
  if (count >= max) {
    return {
      allowed: false,
      remaining: 0,
      reset,
      retryAfter: Math.ceil((reset - now) / 1000),
    }
  }

  // Increment count
  const newCount = count + 1
  inMemoryCache.set(key, { count: newCount, reset }, { ttl: windowMs })

  return {
    allowed: true,
    remaining: Math.max(0, max - newCount),
    reset,
  }
}

/**
 * Detect bot patterns
 */
export async function detectBot(
  request: NextRequest,
  identifier: string
): Promise<{ isBot: boolean; reason?: string }> {
  const userAgent = request.headers.get('user-agent') || ''
  const ip = identifier.startsWith('ip:') ? identifier.replace('ip:', '') : identifier

  // Check user agent
  for (const pattern of BOT_PATTERNS.suspiciousUserAgents) {
    if (pattern.test(userAgent)) {
      // Allow known good bots (Google, Bing, etc.)
      if (userAgent.includes('Googlebot') || userAgent.includes('Bingbot')) {
        continue
      }
      return { isBot: true, reason: 'suspicious_user_agent' }
    }
  }

  // Check rapid requests pattern
  const botKey = getBotDetectionKey(identifier)
  const botData = botDetectionCache.get(botKey) || {
    requestCount: 0,
    failedCount: 0,
    lastRequest: 0,
    flagged: false,
  }

  const now = Date.now()
  const timeSinceLastRequest = now - botData.lastRequest

  // Rapid requests detection
  if (timeSinceLastRequest < BOT_PATTERNS.suspiciousPatterns.rapidRequests.windowMs) {
    botData.requestCount++
    
    if (botData.requestCount > BOT_PATTERNS.suspiciousPatterns.rapidRequests.threshold) {
      botData.flagged = true
      botDetectionCache.set(botKey, botData, { ttl: 300000 })
      return { isBot: true, reason: 'rapid_requests' }
    }
  } else {
    // Reset counter if enough time passed
    botData.requestCount = 1
  }

  botData.lastRequest = now
  botDetectionCache.set(botKey, botData, { ttl: 300000 })

  return { isBot: false }
}

/**
 * Record failed request for bot detection
 */
export function recordFailedRequest(identifier: string): void {
  const botKey = getBotDetectionKey(identifier)
  const botData = botDetectionCache.get(botKey) || {
    requestCount: 0,
    failedCount: 0,
    lastRequest: 0,
    flagged: false,
  }

  botData.failedCount++
  
  // Check if too many failed requests
  if (botData.failedCount > BOT_PATTERNS.suspiciousPatterns.failedRequests.threshold) {
    botData.flagged = true
    logger.warn('[rate-limit] Bot detected - too many failed requests', { identifier })
  }

  botDetectionCache.set(botKey, botData, { ttl: 300000 })
}

/**
 * Get rate limit identifier from request
 * Priority: User ID > IP address
 */
export function getRateLimitIdentifier(
  request: NextRequest,
  userId?: number
): string {
  if (userId) {
    return `user:${userId}`
  }

  // Get IP from headers (Vercel, Cloudflare, etc.)
  const forwarded = request.headers.get('x-forwarded-for')
  const realIp = request.headers.get('x-real-ip')
  const cfConnectingIp = request.headers.get('cf-connecting-ip') // Cloudflare
  
  const ip = cfConnectingIp || forwarded?.split(',')[0]?.trim() || realIp || 'unknown'
  
  return `ip:${ip}`
}

/**
 * Get rate limit configuration for endpoint
 */
export function getRateLimitConfig(pathname: string): RateLimitOptions {
  const config = rateLimitConfig.endpoints[pathname as keyof typeof rateLimitConfig.endpoints]
  
  if (config) {
    return {
      windowMs: config.windowMs,
      max: config.max,
    }
  }

  // Default config
  return {
    windowMs: rateLimitConfig.endpoints.default.windowMs,
    max: rateLimitConfig.endpoints.default.max,
  }
}

/**
 * Create rate limit headers for response
 */
export function createRateLimitHeaders(result: RateLimitResult): Record<string, string> {
  return {
    'X-RateLimit-Limit': result.remaining.toString(),
    'X-RateLimit-Remaining': result.remaining.toString(),
    'X-RateLimit-Reset': result.reset.toString(),
    ...(result.retryAfter && { 'Retry-After': result.retryAfter.toString() }),
  }
}

/**
 * Rate limit middleware for API routes
 * 
 * Usage:
 * ```typescript
 * export async function POST(req: NextRequest) {
 *   const rateLimitResult = await rateLimitMiddleware(req, userId)
 *   if (!rateLimitResult.allowed) {
 *     return errorResponse(rateLimitConfig.endpoints[pathname].message, 429, 'RATE_LIMIT_EXCEEDED')
 *   }
 *   // ... rest of handler
 * }
 * ```
 */
export async function rateLimitMiddleware(
  request: NextRequest,
  userId?: number,
  customOptions?: Partial<RateLimitOptions>
): Promise<RateLimitResult> {
  const identifier = getRateLimitIdentifier(request, userId)
  const pathname = request.nextUrl.pathname
  
  // Get config for endpoint
  const config = getRateLimitConfig(pathname)
  const options: RateLimitOptions = {
    ...config,
    ...customOptions,
    identifier,
  }

  // Check bot detection
  const botDetection = await detectBot(request, identifier)
  if (botDetection.isBot) {
    logger.warn('[rate-limit] Bot detected', { identifier, reason: botDetection.reason })
    return {
      allowed: false,
      remaining: 0,
      reset: Date.now() + options.windowMs,
      retryAfter: Math.ceil(options.windowMs / 1000),
    }
  }

  // Check rate limit
  return await checkRateLimitUnified(identifier, options)
}

