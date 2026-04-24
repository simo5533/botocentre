/**
 * CSRF Middleware Helper for API Routes
 * 
 * Applies CSRF protection to state-changing requests (POST, PATCH, PUT, DELETE)
 */

import { type NextRequest } from 'next/server'
import { requireCSRF, initCSRFToken, getCSRFTokenFromCookie } from '../security/csrf'
import { errorResponse } from '../api-response'

/**
 * Middleware to validate CSRF token for state-changing requests
 * 
 * Usage in API route:
 * ```ts
 * export async function POST(req: NextRequest) {
 *   const csrfError = await validateCSRFMiddleware(req)
 *   if (csrfError) return csrfError
 *   // ... rest of handler
 * }
 * ```
 */
export async function validateCSRFMiddleware(
  req: NextRequest
): Promise<Response | null> {
  const method = req.method

  // Safe methods don't need CSRF protection
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    return null
  }

  try {
    // Get tokens from request
    const cookieToken = await getCSRFTokenFromCookie()
    const headerToken = req.headers.get('x-csrf-token')
    
    // Try to get body token (but don't consume the body yet)
    // For Next.js, we'll handle body tokens in the route handler after parsing
    let bodyToken: string | null = null
    try {
      const clonedReq = req.clone()
      const body = await clonedReq.json().catch(() => null)
      if (body && typeof body === 'object') {
        bodyToken = (body as any).csrfToken || (body as any)._csrf || null
      }
    } catch {
      // Body parsing failed, continue without body token
    }

    // Validate CSRF
    await requireCSRF(method, req.headers, bodyToken ? { csrfToken: bodyToken } : undefined)

    return null // CSRF validation passed
  } catch (error) {
    // CSRF validation failed
    return errorResponse(
      'CSRF token validation failed. Please refresh the page and try again.',
      403,
      'CSRF_TOKEN_INVALID'
    )
  }
}

/**
 * Initialize CSRF token for GET requests
 * Returns the token that should be included in the response
 */
export async function initCSRFForResponse(): Promise<string> {
  return await initCSRFToken()
}

/**
 * Add CSRF token to response headers (optional, for client-side access)
 */
export function addCSRFTokenHeader(headers: Headers, token: string): void {
  headers.set('x-csrf-token', token)
}

