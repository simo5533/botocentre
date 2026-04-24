/**
 * Génération d’ID de corrélation (Web Crypto / Node).
 * Fichier isolé pour éviter les cycles d’imports et bugs Turbopack.
 */

export function generateRequestId(): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const array = new Uint8Array(16)
    crypto.getRandomValues(array)
    return Array.from(array, (byte) => byte.toString(16).padStart(2, '0')).join('')
  }

  if (typeof process !== 'undefined' && process.versions?.node) {
    const { randomBytes } = require('crypto')
    return randomBytes(16).toString('hex')
  }

  return `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`
}
