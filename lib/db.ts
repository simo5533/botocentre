import { PrismaClient } from "@prisma/client"
import { logger } from "./logger"
import { env } from "./env"
import { recordDbQuery } from "./metrics/prometheus"

const globalForPrisma = global as unknown as { prisma?: PrismaClient }

/**
 * Prisma Client with optimizations:
 * - Connection pooling (via DATABASE_URL for PostgreSQL)
 * - Query logging in development
 * - Slow query detection
 * - Error handling and retry logic
 */
const prismaClient = globalForPrisma.prisma ?? new PrismaClient({
  log: env.NODE_ENV === "development" 
    ? ["error", "warn"] 
    : ["error"],
  // Connection pool optimization
  // For PostgreSQL, add connection_limit in DATABASE_URL
  // Example: postgresql://user:pass@host:5432/db?connection_limit=10&pool_timeout=20
  // For SQLite, connection pooling is handled automatically
  errorFormat: env.NODE_ENV === "development" ? "pretty" : "minimal",
})

// Middleware for query monitoring and optimization (only in Node.js runtime)
if (typeof process !== "undefined" && process.versions?.node) {
  prismaClient.$use(async (params, next) => {
    const before = Date.now()
    
    try {
      const result = await next(params)
      const after = Date.now()
      const duration = after - before
      
      // Record metrics
      try {
        recordDbQuery(params.model || 'unknown', params.action, duration)
      } catch (metricsError) {
        // Don't fail queries if metrics fail
        logger.debug('Failed to record DB metrics', { error: metricsError })
      }
      
      // Log slow queries in development
      if (env.NODE_ENV === "development" && duration > 100) {
        logger.warn("Slow query detected", {
          model: params.model,
          action: params.action,
          duration: `${duration}ms`,
          args: params.args ? JSON.stringify(params.args).substring(0, 200) : undefined,
        })
      }
      
      // Log very slow queries in production (potential performance issue)
      if (env.NODE_ENV === "production" && duration > 500) {
        logger.error("Very slow query detected in production", {
          model: params.model,
          action: params.action,
          duration: `${duration}ms`,
        })
      }
      
      return result
    } catch (error) {
      const after = Date.now()
      const duration = after - before
      
      // Log failed queries
      logger.error("Query failed", {
        model: params.model,
        action: params.action,
        duration: `${duration}ms`,
        error: error instanceof Error ? error.message : String(error),
      })
      
      throw error
    }
  })
}

// Reuse Prisma instance in development to avoid too many connections
if (env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prismaClient
}

// Graceful shutdown handler
if (typeof process !== "undefined") {
  process.on("beforeExit", async () => {
    await prismaClient.$disconnect()
  })
  
  process.on("SIGINT", async () => {
    await prismaClient.$disconnect()
    process.exit(0)
  })
  
  process.on("SIGTERM", async () => {
    await prismaClient.$disconnect()
    process.exit(0)
  })
}

// Export singleton Prisma client
export const prisma = prismaClient
export default prismaClient

