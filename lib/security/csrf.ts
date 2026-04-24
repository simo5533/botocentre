/**
 * CSRF (Cross-Site Request Forgery) Protection
 * 
 * Implements Double-Submit Cookie pattern for cookie-based authentication
 * 
 * Pattern: Token stored in both cookie and header/body
 * - Cookie: Set by server, automatically sent by browser
 * - Header/Body: Must be sent by client JavaScript
 * - Validation: Both must match
 */

import { randomBytes, timingSafeEqual } from 'crypto'
import { cookies } from 'next/headers'
import { setCached } from '../redis'
import { logger } from '../logger'

const CSRF_COOKIE_NAME = 'csrf-token'
const CSRF_HEADER_NAME = 'x-csrf-token'
const CSRF_TOKEN_TTL = 3600 // 1 hour

/**
 * Generates a secure CSRF token
 */
export function generateCSRFToken(): string {
  return randomBytes(32).toString('hex')
}

/**
 * Sets CSRF token in HTTP-only cookie
 */
export async function setCSRFTokenCookie(token: string): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.set(CSRF_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: CSRF_TOKEN_TTL,
    path: '/',
  })
}

/**
 * Gets CSRF token from cookie
 */
export async function getCSRFTokenFromCookie(): Promise<string | null> {
  const cookieStore = await cookies()
  return cookieStore.get(CSRF_COOKIE_NAME)?.value || null
}

/**
 * Gets CSRF token from request header
 */
export function getCSRFTokenFromHeader(headers: Headers): string | null {
  return headers.get(CSRF_HEADER_NAME) || headers.get('csrf-token')
}

/**
 * Gets CSRF token from request body
 */
export function getCSRFTokenFromBody(body: Record<string, unknown>): string | null {
  return (body.csrfToken as string) || (body._csrf as string) || null
}

/**
 * Validates CSRF token using Double-Submit Cookie pattern
 * 
 * Token must be present in both:
 * 1. Cookie (set by server)
 * 2. Header or body (sent by client)
 * 
 * Both tokens must match
 */
export async function validateCSRFToken(
  headerToken: string | null,
  bodyToken: string | null,
  cookieToken: string | null
): Promise<boolean> {
  // Get token from header or body (prefer header)
  const clientToken = headerToken || bodyToken

  if (!clientToken || !cookieToken) {
    return false
  }

  // Both tokens must match (constant-time comparison)
  return constantTimeEquals(clientToken, cookieToken)
}

/**
 * Constant-time string comparison to prevent timing attacks
 */
function constantTimeEquals(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false
  }

  // Use Node.js timingSafeEqual for better security
  try {
    const aBuffer = Buffer.from(a, 'utf8')
    const bBuffer = Buffer.from(b, 'utf8')
    return timingSafeEqual(aBuffer, bBuffer)
  } catch {
    // Fallback to manual comparison
    let result = 0
    for (let i = 0; i < a.length; i++) {
      result |= a.charCodeAt(i) ^ b.charCodeAt(i)
    }
    return result === 0
  }
}

/**
 * CSRF Protection Middleware
 * 
 * Validates CSRF token for state-changing requests (POST, PATCH, PUT, DELETE)
 * 
 * Safe methods (GET, HEAD, OPTIONS) are exempt
 */
export async function requireCSRF(
  method: string,
  headers: Headers,
  body?: Record<string, unknown>
): Promise<void> {
  // Safe methods don't need CSRF protection
  const safeMethods = ['GET', 'HEAD', 'OPTIONS']
  if (safeMethods.includes(method.toUpperCase())) {
    return
  }

  // Get tokens
  const cookieToken = await getCSRFTokenFromCookie()
  const headerToken = getCSRFTokenFromHeader(headers)
  const bodyToken = body ? getCSRFTokenFromBody(body) : null

  // Validate
  const isValid = await validateCSRFToken(headerToken, bodyToken, cookieToken)

  if (!isValid) {
    logger.warn('CSRF validation failed', {
      method,
      hasCookieToken: !!cookieToken,
      hasHeaderToken: !!headerToken,
      hasBodyToken: !!bodyToken,
    })
    throw new Error('CSRF token validation failed')
  }
}

/**
 * Initialize CSRF token for a request
 * 
 * Call this on GET requests to set the CSRF cookie
 * Client should read the cookie and send it in subsequent requests
 */
export async function initCSRFToken(): Promise<string> {
  // Check if token already exists
  const existingToken = await getCSRFTokenFromCookie()
  if (existingToken) {
    return existingToken
  }

  // Generate new token
  const token = generateCSRFToken()
  await setCSRFTokenCookie(token)

  // Also cache in Redis for distributed systems (optional)
  try {
    await setCached(`csrf:${token}`, { token }, CSRF_TOKEN_TTL)
  } catch (error) {
    // Non-critical, continue without Redis cache
    logger.debug('CSRF token cache failed (non-critical)', { error })
  }

  return token
}

/**
 * Rotate CSRF token (for security)
 * 
 * Call after sensitive operations
 */
export async function rotateCSRFToken(): Promise<string> {
  const newToken = generateCSRFToken()
  await setCSRFTokenCookie(newToken)
  return newToken
}

