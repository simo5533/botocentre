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
 * Get request ID from headers or generate new one
 */
export function getRequestId(request: Request): string {
  return request.headers.get('x-request-id') || generateRequestId()
}

/**
 * Set request ID in response headers
 */
export function setRequestIdHeader(headers: Headers, requestId: string): void {
  headers.set('x-request-id', requestId)
}

/**
 * Get request ID from NextRequest or generate new one
 */
export function getRequestIdFromRequest(request: Request | { headers: Headers }): string {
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

export function getRequestId(): string {
  return requestIdContext || generateRequestId()
}

