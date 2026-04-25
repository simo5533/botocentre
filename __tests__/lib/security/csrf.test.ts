/**
 * Unit Tests for CSRF Protection
 */

import { describe, it, expect } from '@jest/globals'
import {
  generateCSRFToken,
  getCSRFTokenFromHeader,
  getCSRFTokenFromBody,
} from '../../../lib/security/csrf'

describe('CSRF Protection', () => {
  describe('generateCSRFToken', () => {
    it('should generate a unique token each time', () => {
      const token1 = generateCSRFToken()
      const token2 = generateCSRFToken()

      expect(token1).toBeDefined()
      expect(token2).toBeDefined()
      expect(token1).not.toBe(token2)
    })

    it('should generate token of correct length', () => {
      const token = generateCSRFToken()
      // 32 bytes = 64 hex characters
      expect(token.length).toBe(64)
    })
  })

  describe('getCSRFTokenFromHeader', () => {
    it('should extract token from x-csrf-token header', () => {
      const headers = new Headers({
        'x-csrf-token': 'test-token-123',
      })

      const token = getCSRFTokenFromHeader(headers)
      expect(token).toBe('test-token-123')
    })

    it('should extract token from csrf-token header', () => {
      const headers = new Headers({
        'csrf-token': 'test-token-456',
      })

      const token = getCSRFTokenFromHeader(headers)
      expect(token).toBe('test-token-456')
    })

    it('should return null if token not found', () => {
      const headers = new Headers()
      const token = getCSRFTokenFromHeader(headers)
      expect(token).toBeNull()
    })
  })

  describe('getCSRFTokenFromBody', () => {
    it('should extract token from csrfToken field', () => {
      const body = { csrfToken: 'test-token-123', data: 'test' }
      const token = getCSRFTokenFromBody(body)
      expect(token).toBe('test-token-123')
    })

    it('should extract token from _csrf field', () => {
      const body = { _csrf: 'test-token-456', data: 'test' }
      const token = getCSRFTokenFromBody(body)
      expect(token).toBe('test-token-456')
    })

    it('should return null if token not found', () => {
      const body = { data: 'test' }
      const token = getCSRFTokenFromBody(body)
      expect(token).toBeNull()
    })
  })
})
