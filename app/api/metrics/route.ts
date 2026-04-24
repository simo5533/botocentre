/**
 * Prometheus Metrics Endpoint
 * 
 * GET /api/metrics
 * 
 * Exposes Prometheus metrics in Prometheus text format
 * 
 * SECURITY: Should be protected in production (IP whitelist, auth token, or internal network only)
 */

import { type NextRequest, NextResponse } from 'next/server'
import { register } from '@/lib/metrics/prometheus'
import { env } from '@/lib/env'
import { logger } from '@/lib/logger'

/**
 * Get client IP address
 */
function getClientIP(req: NextRequest): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    req.headers.get('cf-connecting-ip') ||
    'unknown'
  )
}

/**
 * Check if metrics endpoint should be accessible
 * 
 * In production, restrict access to internal network or specific IPs
 */
function isMetricsAccessAllowed(req: NextRequest): boolean {
  // In development, allow all
  if (env.NODE_ENV === 'development') {
    return true
  }

  // In production, check for auth token or IP whitelist
  const authToken = req.headers.get('authorization')
  const expectedToken = process.env.METRICS_TOKEN

  if (expectedToken && authToken === `Bearer ${expectedToken}`) {
    return true
  }

  // Allow internal network (localhost, private IPs)
  const ip = getClientIP(req)
  if (ip === '127.0.0.1' || ip === '::1' || ip.startsWith('192.168.') || ip.startsWith('10.')) {
    return true
  }

  // Deny by default in production
  return false
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    // Security check
    if (!isMetricsAccessAllowed(req)) {
      logger.warn('[metrics] Unauthorized metrics access attempt', {
        ip: getClientIP(req),
      })
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Get metrics in Prometheus format
    const metrics = await register.metrics()

    return new NextResponse(metrics, {
      status: 200,
      headers: {
        'Content-Type': register.contentType,
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    })
  } catch (error) {
    logger.error('[metrics] Error generating metrics', {
      error: error instanceof Error ? error : new Error(String(error)),
    })
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

