import { env } from '@/lib/env'
import { successResponse, errorResponse } from '@/lib/api-response'
import { checkDatabaseHealth, getDatabaseStats } from '@/lib/db/db-helpers'
import { ensureRedisInitialized, isRedisAvailable } from '@/lib/redis'
import { logger } from '@/lib/logger'

/**
 * Health check endpoint
 * Returns the health status of the application and database
 * GET /api/health
 */
export async function GET() {
  const startTime = Date.now()

  try {
    // Check database connection with timeout
    const dbHealthy = await checkDatabaseHealth()
    const dbLatency = Date.now() - startTime

    if (!dbHealthy) {
      return errorResponse('Database connection failed', 503, 'SERVICE_UNAVAILABLE')
    }

    // Get database stats (non-blocking, don't fail if it errors)
    let dbStats = null
    try {
      dbStats = await getDatabaseStats()
    } catch (error) {
      logger.warn('Failed to get database stats for health check', { error })
    }

    await ensureRedisInitialized()

    return successResponse({
      status: 'ok',
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      database: {
        status: 'connected',
        latency: `${dbLatency}ms`,
        ...(dbStats && { stats: dbStats }),
      },
      cache: {
        status: isRedisAvailable() ? 'connected' : 'unavailable',
      },
      environment: env.NODE_ENV,
      version: process.env.npm_package_version || '0.1.0',
    })
  } catch (error) {
    logger.error('Health check failed', error)
    return errorResponse(
      `Service unavailable: ${error instanceof Error ? error.message : 'Unknown error'}`,
      503,
      'SERVICE_UNAVAILABLE'
    )
  }
}
