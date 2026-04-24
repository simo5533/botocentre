/**
 * Simple in-memory rate limiter using LRU cache
 * For production, consider using Redis or a dedicated rate limiting service
 */

import { LRUCache } from 'lru-cache'

type RateLimitOptions = {
  interval: number // Time window in milliseconds
  uniqueTokenPerInterval: number // Max requests per interval
}

const rateLimitCache = new LRUCache<string, number>({
  max: 10000, // Max entries in cache
  ttl: 60000, // 1 minute default TTL
})

/**
 * Checks if a request should be rate limited
 * @param identifier - Unique identifier (IP address, user ID, etc.)
 * @param options - Rate limit options
 * @returns true if request is allowed, false if rate limited
 */
export function checkRateLimit(
  identifier: string,
  options: RateLimitOptions = {
    interval: 60000, // 1 minute
    uniqueTokenPerInterval: 10, // 10 requests per minute
  }
): boolean {
  const key = `${identifier}:${Math.floor(Date.now() / options.interval)}`
  const count = rateLimitCache.get(key) || 0

  if (count >= options.uniqueTokenPerInterval) {
    return false
  }

  rateLimitCache.set(key, count + 1, { ttl: options.interval })
  return true
}

/**
 * Gets the remaining requests for an identifier
 */
export function getRemainingRequests(
  identifier: string,
  options: RateLimitOptions = {
    interval: 60000,
    uniqueTokenPerInterval: 10,
  }
): number {
  const key = `${identifier}:${Math.floor(Date.now() / options.interval)}`
  const count = rateLimitCache.get(key) || 0
  return Math.max(0, options.uniqueTokenPerInterval - count)
}

/**
 * Gets rate limit identifier from request
 * Uses IP address or user ID if available
 */
export function getRateLimitIdentifier(request: Request, userId?: number): string {
  if (userId) {
    return `user:${userId}`
  }

  // Try to get IP from headers (Vercel, Cloudflare, etc.)
  const forwarded = request.headers.get('x-forwarded-for')
  const realIp = request.headers.get('x-real-ip')
  const ip = forwarded?.split(',')[0] || realIp || 'unknown'

  return `ip:${ip}`
}

