/**
 * Redis cache utility
 * Provides server-side caching for improved performance
 * Falls back gracefully if Redis is not available
 */

import { logger } from './logger'
import { env } from './env'

// Type for Redis client (ioredis)
type RedisClient = {
  get: (key: string) => Promise<string | null>
  setex: (key: string, ttl: number, value: string) => Promise<void>
  del: (...keys: string[]) => Promise<number>
  keys: (pattern: string) => Promise<string[]>
  connect: () => Promise<void>
  on: (event: string, callback: (err?: Error) => void) => void
}

let redisClient: RedisClient | null = null
let redisAvailable = false

// Try to import and initialize Redis
try {
  // Dynamic import to avoid errors if ioredis is not installed
  const Redis = require('ioredis')
  
  redisClient = new Redis({
    host: env.REDIS_HOST || 'localhost',
    port: parseInt(env.REDIS_PORT || '6379', 10),
    password: env.REDIS_PASSWORD,
    retryStrategy: (times: number) => {
      const delay = Math.min(times * 50, 2000)
      return delay
    },
    maxRetriesPerRequest: 3,
    lazyConnect: true,
    enableOfflineQueue: false, // Don't queue commands if disconnected
  })

  // Test connection (async, don't block)
  if (redisClient) {
    redisClient.connect().then(() => {
      redisAvailable = true
      logger.info('Redis connected successfully')
    }).catch((err: Error) => {
      logger.warn('Redis connection failed, continuing without cache', { error: err.message })
      redisAvailable = false
      redisClient = null
    })

    redisClient.on('error', (err?: Error) => {
      logger.warn('Redis error', { error: err?.message || 'Unknown error' })
      redisAvailable = false
    })

    redisClient.on('close', () => {
      redisAvailable = false
    })
  }
} catch (error) {
  // ioredis not installed or other error
  logger.warn('Redis not available (ioredis not installed or error), continuing without cache', { 
    error: error instanceof Error ? error.message : String(error) 
  })
  redisAvailable = false
  redisClient = null
}

/**
 * Get cached value
 */
export async function getCached<T>(key: string): Promise<T | null> {
  if (!redisAvailable || !redisClient) {
    return null
  }

  try {
    const cached = await redisClient.get(key)
    if (!cached) {
      return null
    }
    return JSON.parse(cached) as T
  } catch (error) {
    logger.error('Redis get error', error, { key })
    return null
  }
}

/**
 * Set cached value with TTL
 */
export async function setCached<T>(
  key: string,
  value: T,
  ttl: number = 3600 // 1 hour default
): Promise<void> {
  if (!redisAvailable || !redisClient) {
    return
  }

  try {
    await redisClient.setex(key, ttl, JSON.stringify(value))
  } catch (error) {
    logger.error('Redis set error', error, { key, ttl })
  }
}

/**
 * Delete cached value
 */
export async function deleteCached(key: string): Promise<void> {
  if (!redisAvailable || !redisClient) {
    return
  }

  try {
    await redisClient.del(key)
  } catch (error) {
    logger.error('Redis delete error', error, { key })
  }
}

/**
 * Delete multiple cached values by pattern
 * WARNING: Use with caution - SCAN is preferred for production with large key counts
 */
export async function deleteCachedPattern(pattern: string): Promise<void> {
  if (!redisAvailable || !redisClient) {
    return
  }

  try {
    const keys = await redisClient.keys(pattern)
    if (keys.length > 0) {
      // Delete in batches to avoid blocking Redis
      const batchSize = 100
      for (let i = 0; i < keys.length; i += batchSize) {
        const batch = keys.slice(i, i + batchSize)
        await redisClient.del(...batch)
      }
      logger.debug(`Deleted ${keys.length} cache keys matching pattern: ${pattern}`)
    }
  } catch (error) {
    logger.error('Redis delete pattern error', error, { pattern })
  }
}

/**
 * Check if Redis is available
 */
export function isRedisAvailable(): boolean {
  return redisAvailable
}

