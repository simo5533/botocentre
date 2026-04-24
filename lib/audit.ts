/**
 * Audit logging utilities
 * Logs critical actions for security and compliance
 */

import { prisma } from './db'
import { logger } from './logger'
import { pickCorrelationId } from './correlation/http-correlation'

export type ActorType = 'STUDENT' | 'ADMIN'

export interface AuditLogData {
  actorType: ActorType
  actorId: number
  action: string
  entityType?: string
  entityId?: number
  details?: Record<string, unknown>
  ipAddress?: string
  userAgent?: string
  requestId?: string
  status?: 'SUCCESS' | 'ERROR'
  error?: string
}

/**
 * Logs an audit event to the database
 * In production, this should also send to external logging service
 */
export async function logAuditEvent(data: AuditLogData): Promise<void> {
  try {
    // Get request ID from context if available
    const requestId = data.requestId || pickCorrelationId()

    // Log to structured logger first (for immediate visibility)
    logger.info('Audit Event', {
      actorType: data.actorType,
      actorId: data.actorId,
      action: data.action,
      entityType: data.entityType,
      entityId: data.entityId,
      details: data.details,
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
      requestId,
      status: data.status || 'SUCCESS',
      timestamp: new Date().toISOString(),
    })

    // Store in database (non-blocking)
    try {
      // Type assertion for Prisma client (auditLog may not be available until Prisma is regenerated)
      await (prisma as any).auditLog?.create({
        data: {
          actorType: data.actorType,
          actorId: data.actorId,
          action: data.action,
          entityType: data.entityType || null,
          entityId: data.entityId || null,
          details: data.details ? (data.details as any) : null,
          ipAddress: data.ipAddress || null,
          userAgent: data.userAgent || null,
          requestId: requestId || null,
          status: data.status || 'SUCCESS',
          error: data.error || null,
        },
      })
    } catch (dbError) {
      // Log DB error but don't throw (audit should never break the app)
      logger.error('Failed to store audit log in database', dbError as Error, {
        action: data.action,
        actorType: data.actorType,
        actorId: data.actorId,
      })
    }
  } catch (error) {
    // Don't throw - audit logging should never break the application
    logger.error('Failed to log audit event', error as Error, {
      action: data.action,
      actorType: data.actorType,
      actorId: data.actorId,
    })
  }
}

/**
 * Logs authentication events
 */
export async function logAuthEvent(
  actorType: ActorType,
  actorId: number,
  action: 'LOGIN' | 'LOGOUT' | 'LOGIN_FAILED',
  ipAddress?: string,
  userAgent?: string,
  requestId?: string,
  error?: string
): Promise<void> {
  await logAuditEvent({
    actorType,
    actorId,
    action,
    entityType: 'AUTH',
    ipAddress,
    userAgent,
    requestId,
    status: action === 'LOGIN_FAILED' ? 'ERROR' : 'SUCCESS',
    error,
  })
}

/**
 * Logs data access events
 */
export async function logDataAccess(
  actorType: ActorType,
  actorId: number,
  entityType: string,
  action: 'READ' | 'CREATE' | 'UPDATE' | 'DELETE' | 'DOWNLOAD',
  entityId?: number,
  details?: Record<string, unknown>,
  ipAddress?: string,
  userAgent?: string,
  requestId?: string,
  error?: string
): Promise<void> {
  await logAuditEvent({
    actorType,
    actorId,
    action: `${action}_${entityType.toUpperCase()}`,
    entityType,
    entityId,
    details,
    ipAddress,
    userAgent,
    requestId,
    status: error ? 'ERROR' : 'SUCCESS',
    error,
  })
}

/**
 * Logs security events
 */
export async function logSecurityEvent(
  actorType: ActorType,
  actorId: number,
  event: string,
  details?: Record<string, unknown>,
  ipAddress?: string,
  userAgent?: string,
  requestId?: string,
  error?: string
): Promise<void> {
  await logAuditEvent({
    actorType,
    actorId,
    action: `SECURITY_${event}`,
    entityType: 'SECURITY',
    details,
    ipAddress,
    userAgent,
    requestId,
    status: error ? 'ERROR' : 'SUCCESS',
    error,
  })
}

