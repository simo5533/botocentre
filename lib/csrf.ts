/**
 * CSRF (Cross-Site Request Forgery) protection utilities
 * Generates and validates CSRF tokens
 */

import { randomBytes } from 'crypto'

/**
 * Generates a secure CSRF token
 */
export function generateCSRFToken(): string {
  return randomBytes(32).toString('hex')
}

/**
 * Validates a CSRF token
 * In production, tokens should be stored in session/cache
 */
export function validateCSRFToken(token: string, sessionToken: string): boolean {
  if (!token || !sessionToken) {
    return false
  }

  // Use constant-time comparison to prevent timing attacks
  return constantTimeEquals(token, sessionToken)
}

/**
 * Constant-time string comparison to prevent timing attacks
 */
function constantTimeEquals(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false
  }

  let result = 0
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }

  return result === 0
}

/**
 * Gets CSRF token from request header
 */
export function getCSRFTokenFromHeader(headers: Headers): string | null {
  return headers.get('x-csrf-token') || headers.get('csrf-token')
}

/**
 * Gets CSRF token from request body
 */
export function getCSRFTokenFromBody(body: Record<string, unknown>): string | null {
  return (body.csrfToken as string) || (body._csrf as string) || null
}

