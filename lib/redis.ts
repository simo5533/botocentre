/**
 * Redis cache utility
 * Chargement paresseux : ioredis n'est importé que si REDIS_HOST est défini (évite erreurs de build / connexion inutile).
 */

import { logger } from './logger'
import { env } from './env'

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
let initPromise: Promise<void> | null = null

/**
 * Initialise Redis une seule fois si REDIS_HOST est configuré.
 * À appeler avant getCached / isRedisAvailable pour un état à jour.
 */
export async function ensureRedisInitialized(): Promise<void> {
  if (initPromise) {
    await initPromise
    return
  }

  initPromise = (async () => {
    if (!env.REDIS_HOST) {
      redisAvailable = false
      redisClient = null
      return
    }

    try {
      const { default: Redis } = await import('ioredis')
      const client = new Redis({
        host: env.REDIS_HOST,
        port: parseInt(env.REDIS_PORT || '6379', 10),
        password: env.REDIS_PASSWORD,
        retryStrategy: (times: number) => Math.min(times * 50, 2000),
        maxRetriesPerRequest: 3,
        lazyConnect: true,
        enableOfflineQueue: false,
      }) as unknown as RedisClient

      redisClient = client

      client.on('error', (err?: Error) => {
        logger.warn('Redis error', { error: err?.message || 'Unknown error' })
        redisAvailable = false
      })
      client.on('close', () => {
        redisAvailable = false
      })

      await client.connect()
      redisAvailable = true
      logger.info('Redis connected successfully')
    } catch (error) {
      logger.warn('Redis not available, continuing without cache', {
        error: error instanceof Error ? error.message : String(error),
      })
      redisAvailable = false
      redisClient = null
    }
  })()

  await initPromise
}

export async function getCached<T>(key: string): Promise<T | null> {
  await ensureRedisInitialized()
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

export async function setCached<T>(
  key: string,
  value: T,
  ttl: number = 3600
): Promise<void> {
  await ensureRedisInitialized()
  if (!redisAvailable || !redisClient) {
    return
  }

  try {
    await redisClient.setex(key, ttl, JSON.stringify(value))
  } catch (error) {
    logger.error('Redis set error', error, { key, ttl })
  }
}

export async function deleteCached(key: string): Promise<void> {
  await ensureRedisInitialized()
  if (!redisAvailable || !redisClient) {
    return
  }

  try {
    await redisClient.del(key)
  } catch (error) {
    logger.error('Redis delete error', error, { key })
  }
}

export async function deleteCachedPattern(pattern: string): Promise<void> {
  await ensureRedisInitialized()
  if (!redisAvailable || !redisClient) {
    return
  }

  try {
    const keys = await redisClient.keys(pattern)
    if (keys.length > 0) {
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

export function isRedisAvailable(): boolean {
  return redisAvailable
}
