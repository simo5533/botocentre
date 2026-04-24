/**
 * Request ID Middleware
 * 
 * Generates unique request IDs for correlation across services
 * Uses Web Crypto API for Edge runtime compatibility
 */

/**
 * Generate a unique request ID
 * Compatible with Edge runtime (uses Web Crypto API)
 */
export function generateRequestId(): string {
  // Use Web Crypto API for Edge runtime compatibility
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    // Browser/Edge runtime: use Web Crypto API
    const array = new Uint8Array(16)
    crypto.getRandomValues(array)
    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('')
  }
  
  // Fallback for Node.js runtime (should not be needed in Edge)
  if (typeof process !== 'undefined' && process.versions?.node) {
    // Node.js runtime: use Node.js crypto
    const { randomBytes } = require('crypto')
    return randomBytes(16).toString('hex')
  }
  
  // Ultimate fallback: use timestamp + random
  return `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`
}

/**
 * Set request ID in response headers
 */
export function setRequestIdHeader(headers: Headers, requestId: string): void {
  headers.set('x-request-id', requestId)
}

/**
 * Lit x-request-id sur la requête ou en génère un nouveau.
 * (Nom sans « getRequestId » pour éviter un bug Turbopack / symboles dupliqués.)
 */
export function extractRequestIdFromHeaders(request: Request | { headers: Headers }): string {
  const headers = 'headers' in request ? request.headers : new Headers()
  return headers.get('x-request-id') || generateRequestId()
}

/**
 * Get request ID from context (for use in async functions)
 * Uses AsyncLocalStorage if available, otherwise generates new ID
 */
let requestIdContext: string | null = null

export function setRequestIdContext(id: string): void {
  requestIdContext = id
}

/**
 * Résout l’ID de requête (headers → contexte → nouveau).
 * Nom distinct des autres helpers pour éviter les conflits avec Turbopack.
 */
export function resolveRequestId(request?: Request): string {
  if (request) {
    const headerId = request.headers.get('x-request-id')
    if (headerId) {
      return headerId
    }
  }
  return requestIdContext || generateRequestId()
}

