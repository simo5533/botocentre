/**
 * Unit Tests for Audit Logging
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals'

// Mock Prisma before importing audit module
const mockCreate = jest.fn()
jest.mock('@/lib/db', () => ({
  prisma: {
    auditLog: {
      create: mockCreate,
    },
  },
}))

// Mock logger
jest.mock('@/lib/logger', () => ({
  logger: {
    info: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn(),
  },
}))

// Mock request ID
jest.mock('@/lib/correlation/http-correlation', () => ({
  pickCorrelationId: jest.fn(() => 'test-request-id'),
  readCorrelationFromHeaders: jest.fn(() => 'test-request-id'),
  setRequestIdHeader: jest.fn(),
  setRequestIdContext: jest.fn(),
}))

// Import after mocks are set up
import { logAuditEvent, logAuthEvent, logDataAccess, logSecurityEvent } from '@/lib/audit'

describe('Audit Logging', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockCreate.mockResolvedValue({ id: 1 })
  })

  describe('logAuditEvent', () => {
    it('should log audit event with all fields', async () => {
      await logAuditEvent({
        actorType: 'ADMIN',
        actorId: 1,
        action: 'TEST_ACTION',
        entityType: 'STUDENT',
        entityId: 2,
        details: { test: 'data' },
        ipAddress: '127.0.0.1',
        userAgent: 'test-agent',
        requestId: 'req-123',
        status: 'SUCCESS',
      })

      expect(mockCreate).toHaveBeenCalled()
    })

    it('should handle errors gracefully', async () => {
      mockCreate.mockRejectedValueOnce(new Error('DB Error'))

      // Should not throw
      await expect(
        logAuditEvent({
          actorType: 'STUDENT',
          actorId: 1,
          action: 'TEST',
        })
      ).resolves.not.toThrow()
    })
  })

  describe('logAuthEvent', () => {
    it('should log authentication event', async () => {
      await logAuthEvent('STUDENT', 1, 'LOGIN', '127.0.0.1', 'test-agent', 'req-123')

      expect(mockCreate).toHaveBeenCalled()
    })
  })

  describe('logDataAccess', () => {
    it('should log data access event', async () => {
      await logDataAccess(
        'ADMIN',
        1,
        'STUDENT',
        'CREATE',
        2,
        { test: 'data' },
        '127.0.0.1',
        'test-agent',
        'req-123'
      )

      expect(mockCreate).toHaveBeenCalled()
    })
  })

  describe('logSecurityEvent', () => {
    it('should log security event', async () => {
      await logSecurityEvent(
        'ADMIN',
        1,
        'LOGIN_FAILED',
        { reason: 'invalid_password' },
        '127.0.0.1',
        'test-agent',
        'req-123'
      )

      expect(mockCreate).toHaveBeenCalled()
    })
  })
})

