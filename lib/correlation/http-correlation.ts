/**
 * Headers / contexte pour l’ID de corrélation (pas de nom « getRequestId » : bug Turbopack).
 */

import { generateRequestId } from './generate-request-id'

export function setRequestIdHeader(headers: Headers, requestId: string): void {
  headers.set('x-request-id', requestId)
}

/** Lit x-request-id ou en génère un nouveau. */
export function readCorrelationFromHeaders(request: Request | { headers: Headers }): string {
  const headers = 'headers' in request ? request.headers : new Headers()
  return headers.get('x-request-id') || generateRequestId()
}

let requestIdContext: string | null = null

export function setRequestIdContext(id: string): void {
  requestIdContext = id
}

/** Headers → contexte stocké → nouveau ID. */
export function pickCorrelationId(request?: Request): string {
  if (request) {
    const headerId = request.headers.get('x-request-id')
    if (headerId) {
      return headerId
    }
  }
  return requestIdContext || generateRequestId()
}
