/**
 * Database helper utilities
 * Provides optimized query patterns and common database operations
 */

import { prisma } from "../db"
import { logger } from "../logger"

/**
 * Execute a query with retry logic for transient errors
 */
export async function withRetry<T>(
  query: () => Promise<T>,
  maxRetries: number = 3,
  delay: number = 1000
): Promise<T> {
  let lastError: Error | unknown
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await query()
    } catch (error) {
      lastError = error
      
      // Check if error is retryable (connection errors, timeouts)
      const isRetryable = 
        error instanceof Error && (
          error.message.includes("connection") ||
          error.message.includes("timeout") ||
          error.message.includes("ECONNREFUSED") ||
          error.message.includes("ETIMEDOUT")
        )
      
      if (!isRetryable || attempt === maxRetries) {
        throw error
      }
      
      // Wait before retrying (exponential backoff)
      const waitTime = delay * Math.pow(2, attempt - 1)
      logger.warn(`Query failed, retrying (attempt ${attempt}/${maxRetries})`, {
        error: error instanceof Error ? error.message : String(error),
        waitTime: `${waitTime}ms`,
      })
      
      await new Promise((resolve) => setTimeout(resolve, waitTime))
    }
  }
  
  throw lastError
}

/**
 * Execute multiple queries in a transaction with timeout
 */
// Type helper for Prisma transaction client
type PrismaTransactionClient = Parameters<Parameters<typeof prisma.$transaction>[0]>[0]

export async function withTransaction<T>(
  queries: (tx: PrismaTransactionClient) => Promise<T>,
  timeout: number = 10000 // 10 seconds default
): Promise<T> {
  let timeoutId: NodeJS.Timeout | null = null
  let isResolved = false
  
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      if (!isResolved) {
        reject(new Error("Transaction timeout"))
      }
    }, timeout)
  })
  
  try {
    // Use callback form of $transaction for type safety
    // The transaction client (tx) is a PrismaClient without $connect, $disconnect, etc.
    const transactionPromise = prisma.$transaction(async (tx) => {
      return await queries(tx)
    })
    
    // Race between transaction and timeout
    const result = await Promise.race([
      transactionPromise.then((value) => {
        isResolved = true
        if (timeoutId) clearTimeout(timeoutId)
        return value
      }),
      timeoutPromise,
    ]) as T
    
    return result
  } catch (error) {
    // Clear timeout on error
    isResolved = true
    if (timeoutId) {
      clearTimeout(timeoutId)
    }
    throw error
  }
}

/**
 * Batch find operations for better performance
 * Groups multiple findUnique queries into a single transaction
 */
export async function batchFindUnique<T extends { id: number }>(
  model: keyof typeof prisma,
  ids: number[]
): Promise<T[]> {
  if (ids.length === 0) return []
  
  // Use transaction to batch queries
  const results = await prisma.$transaction(
    ids.map((id) =>
      (prisma[model] as any).findUnique({
        where: { id },
      })
    )
  )
  
  return results.filter((r: T | null): r is T => r !== null)
}

/**
 * Pagination helper with optimized count query
 */
export interface PaginationParams {
  page: number
  pageSize: number
}

export interface PaginationResult<T> {
  data: T[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
    hasMore: boolean
  }
}

export async function paginateQuery<T>(
  findManyQuery: () => Promise<T[]>,
  countQuery: () => Promise<number>,
  params: PaginationParams
): Promise<PaginationResult<T>> {
  const { page, pageSize } = params
  
  // Execute queries in parallel for better performance
  const [data, total] = await Promise.all([
    findManyQuery(),
    countQuery(),
  ])
  
  const totalPages = Math.ceil(total / pageSize)
  
  return {
    data,
    pagination: {
      page,
      pageSize,
      total,
      totalPages,
      hasMore: page < totalPages,
    },
  }
}

/**
 * Check if database connection is healthy
 */
export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`
    return true
  } catch (error) {
    logger.error("Database health check failed", error)
    return false
  }
}

/**
 * Get database statistics (for monitoring)
 */
export async function getDatabaseStats() {
  try {
    const [studentCount, attestationCount, messageCount] = await Promise.all([
      prisma.student.count(),
      prisma.attestationRequest.count(),
      prisma.chatMessage.count(),
    ])
    
    return {
      students: studentCount,
      attestations: attestationCount,
      messages: messageCount,
      timestamp: new Date().toISOString(),
    }
  } catch (error) {
    logger.error("Failed to get database stats", error)
    return null
  }
}

