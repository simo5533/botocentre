/**
 * API Middleware utilities
 * Provides common middleware functions for API routes
 */

import { type NextRequest } from "next/server"
import { checkRateLimit, getRateLimitIdentifier } from "../rate-limit"
import { RateLimitError } from "../errors"
import { logger } from "../logger"
import { pickCorrelationId, setRequestIdHeader } from "../correlation/http-correlation"
import { setRequestId as setSentryRequestId } from "../sentry"

/**
 * Rate limiting middleware
 * Applies rate limiting to API routes
 */
export async function withRateLimit(
  req: NextRequest,
  userId?: number,
  options?: { interval?: number; uniqueTokenPerInterval?: number }
): Promise<void> {
  const identifier = getRateLimitIdentifier(req, userId)
  const isAllowed = checkRateLimit(identifier, {
    interval: options?.interval || 60000, // 1 minute default
    uniqueTokenPerInterval: options?.uniqueTokenPerInterval || 10, // 10 requests default
  })

  if (!isAllowed) {
    throw new RateLimitError(
      `Trop de requêtes. Limite: ${options?.uniqueTokenPerInterval || 10} requêtes par minute.`
    )
  }
}

/**
 * Request logging middleware
 * Logs request details for monitoring and debugging
 */
export function logRequest(
  req: NextRequest,
  route: string,
  metadata?: Record<string, unknown>
): string {
  const requestId = pickCorrelationId(req)
  const ipAddress = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "unknown"
  const userAgent = req.headers.get("user-agent") || "unknown"

  // Set request ID in logger and Sentry
  logger.setRequestId(requestId)
  setSentryRequestId(requestId)

  logger.info("API Request", {
    route,
    method: req.method,
    ip: ipAddress,
    userAgent,
    requestId,
    ...metadata,
  })

  return requestId
}

/**
 * Error handling wrapper
 * Wraps API route handlers with consistent error handling
 */
export function withErrorHandling<T>(
  handler: (req: NextRequest) => Promise<Response>,
  routeName: string
) {
  return async (req: NextRequest): Promise<Response> => {
    const startTime = Date.now()
    const requestId = logRequest(req, routeName)

    try {
      const response = await handler(req)
      const duration = Date.now() - startTime

      // Add request ID to response headers
      setRequestIdHeader(response.headers, requestId)

      logger.info("API Request Success", {
        route: routeName,
        duration: `${duration}ms`,
        requestId,
        status: response.status,
      })

      return response
    } catch (error) {
      const duration = Date.now() - startTime

      logger.error("API Request Error", error, {
        route: routeName,
        duration: `${duration}ms`,
        requestId,
      })

      // Re-throw to let route handler handle it
      throw error
    }
  }
}

/**
 * Validate request body size
 * Prevents large payload attacks
 */
export function validateBodySize(body: string, maxSize: number = 100000): void {
  if (body.length > maxSize) {
    throw new Error(`Request body too large. Maximum size: ${maxSize} bytes`)
  }
}

/**
 * Get request metadata for logging
 */
export function getRequestMetadata(req: NextRequest): {
  ip: string
  userAgent: string
  method: string
  url: string
} {
  return {
    ip: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "unknown",
    userAgent: req.headers.get("user-agent") || "unknown",
    method: req.method,
    url: req.url,
  }
}

