/**
 * Metrics Middleware for API Routes
 * 
 * Records HTTP request metrics automatically
 */

import { type NextRequest, NextResponse } from 'next/server'
import { recordHttpRequest } from '../metrics/prometheus'

/**
 * Wraps an API route handler to automatically record metrics
 */
export function withMetrics<T extends NextRequest>(
  handler: (req: T, ...args: any[]) => Promise<NextResponse>
) {
  return async (req: T, ...args: any[]): Promise<NextResponse> => {
    const start = Date.now()
    const method = req.method
    const url = new URL(req.url)
    const route = url.pathname

    try {
      const response = await handler(req, ...args)
      const duration = Date.now() - start
      const status = response.status

      // Record metrics
      recordHttpRequest(method, route, status, duration)

      return response
    } catch (error) {
      const duration = Date.now() - start
      const status = error instanceof Error && 'statusCode' in error 
        ? (error as any).statusCode 
        : 500

      // Record metrics for error
      recordHttpRequest(method, route, status, duration)

      throw error
    }
  }
}

