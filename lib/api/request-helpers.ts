/**
 * Request Helpers for API Routes
 * 
 * Utilities to extract metadata from NextRequest for audit logging and security
 */

import { type NextRequest } from 'next/server'
import { readCorrelationFromHeaders } from '../correlation/http-correlation'

export interface RequestMetadata {
  ipAddress: string | null
  userAgent: string | null
  requestId: string
}

/**
 * Extract request metadata from NextRequest
 */
export function getRequestMetadata(req: NextRequest): RequestMetadata {
  // Get IP address (check various headers for proxies/load balancers)
  const ipAddress =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    req.headers.get('cf-connecting-ip') || // Cloudflare
    req.headers.get('x-client-ip') ||
    null

  // Get user agent
  const userAgent = req.headers.get('user-agent') || null

  // Get or generate request ID
  const requestId = readCorrelationFromHeaders(req)

  return {
    ipAddress,
    userAgent,
    requestId,
  }
}

