/**
 * Sentry Utilities
 *
 * Helper functions for Sentry integration
 */

import * as Sentry from '@sentry/nextjs'
import { logger } from './logger'

/**
 * Capture exception with context
 */
export function captureException(
  error: Error | unknown,
  context?: {
    tags?: Record<string, string>
    extra?: Record<string, any>
    user?: { id?: number; email?: string }
    level?: 'error' | 'warning' | 'info' | 'fatal'
  }
) {
  if (context?.tags) {
    Object.entries(context.tags).forEach(([key, value]) => {
      Sentry.setTag(key, value)
    })
  }

  if (context?.extra) {
    Sentry.setExtras(context.extra)
  }

  if (context?.user) {
    Sentry.setUser({
      id: context.user.id?.toString(),
      email: context.user.email,
    })
  }

  const level = context?.level || 'error'
  Sentry.captureException(error, { level })

  // Also log locally (avoid recursion by using console directly)
  if (process.env.NODE_ENV === 'development') {
    console.error('[Sentry] Exception captured', error, context)
  }
}

/**
 * Capture message
 */
export function captureMessage(
  message: string,
  level: 'error' | 'warning' | 'info' | 'fatal' = 'info',
  context?: {
    tags?: Record<string, string>
    extra?: Record<string, any>
  }
) {
  if (context?.tags) {
    Object.entries(context.tags).forEach(([key, value]) => {
      Sentry.setTag(key, value)
    })
  }

  if (context?.extra) {
    Sentry.setExtras(context.extra)
  }

  Sentry.captureMessage(message, level)

  // Also log locally (avoid recursion by using console directly)
  if (process.env.NODE_ENV === 'development') {
    console.log(`[Sentry] Message captured: ${message}`, context)
  }
}

/**
 * Add breadcrumb
 */
export function addBreadcrumb(
  message: string,
  category?: string,
  level: 'error' | 'warning' | 'info' | 'debug' = 'info',
  data?: Record<string, any>
) {
  Sentry.addBreadcrumb({
    message,
    category,
    level,
    data,
    timestamp: Date.now() / 1000,
  })
}

/**
 * Set user context
 */
export function setUser(user: { id?: number; email?: string; username?: string }) {
  Sentry.setUser({
    id: user.id?.toString(),
    email: user.email,
    username: user.username,
  })
}

/**
 * Clear user context (logout)
 */
export function clearUser() {
  Sentry.setUser(null)
}

/**
 * Start transaction for performance monitoring
 * Note: In Sentry v10+, transactions are handled automatically.
 * This function is kept for compatibility but does nothing.
 * @deprecated Transactions are now handled automatically by Sentry
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function startTransaction(
  _name: string,
  _op: string = 'custom',
  _data?: Record<string, any>
) {
  // Sentry v10+ handles transactions automatically
  // This function is kept for compatibility but no longer needed
  // Use Sentry.startSpan() if manual transaction control is needed
  return null
}

/**
 * Set request ID for correlation
 */
export function setRequestId(requestId: string) {
  Sentry.setTag('request_id', requestId)
  Sentry.setContext('request', { id: requestId })
}
