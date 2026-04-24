/**
 * Structured logging utility
 * Provides consistent logging across the application
 * Integrated with Sentry for error tracking
 */

import { captureException, captureMessage, addBreadcrumb } from './sentry'
import { generateRequestId } from './correlation/generate-request-id'
import { redactObject } from './logger/redaction'

type LogLevel = "debug" | "info" | "warn" | "error"

interface LogContext {
  [key: string]: unknown
  requestId?: string
}

class Logger {
  private requestId: string | null = null

  /**
   * Set request ID for correlation
   */
  setRequestId(requestId: string): void {
    this.requestId = requestId
  }

  /**
   * ID de corrélation courant (évite le nom getRequestId, réservé / confus pour Turbopack).
   */
  getCorrelationId(): string {
    return this.requestId || generateRequestId()
  }

  private formatMessage(level: LogLevel, message: string, context?: LogContext): string {
    const timestamp = new Date().toISOString()
    const requestId = context?.requestId || this.requestId || generateRequestId()
    
    // Redact sensitive data from context
    const redactedContext = context ? redactObject(context as Record<string, any>) : undefined
    
    const logEntry = {
      timestamp,
      level: level.toUpperCase(),
      message,
      requestId,
      ...(redactedContext && { context: redactedContext }),
      environment: process.env.NODE_ENV || "development",
    }

    return JSON.stringify(logEntry)
  }

  private log(level: LogLevel, message: string, context?: LogContext): void {
    const formatted = this.formatMessage(level, message, context)
    const requestId = context?.requestId || this.requestId

    // Add breadcrumb to Sentry (only if Sentry is available and not in recursion)
    try {
      if (typeof window === 'undefined') {
        // Server-side only
        // Map 'warn' to 'warning' for Sentry compatibility
        const sentryLevel = level === 'warn' ? 'warning' : level
        addBreadcrumb(message, 'logger', sentryLevel as 'debug' | 'info' | 'error' | 'warning', { ...context, requestId })
      }
    } catch {
      // Ignore Sentry errors to prevent recursion
    }

    switch (level) {
      case "error":
        console.error(formatted)
        break
      case "warn":
        console.warn(formatted)
        break
      case "debug":
        if (process.env.NODE_ENV === "development") {
          console.debug(formatted)
        }
        break
      default:
        console.log(formatted)
    }
  }

  debug(message: string, context?: LogContext): void {
    this.log("debug", message, context)
  }

  info(message: string, context?: LogContext): void {
    this.log("info", message, context)
  }

  warn(message: string, context?: LogContext): void {
    this.log("warn", message, context)
    
    // Capture warnings in Sentry (optional, can be disabled)
    if (process.env.SENTRY_CAPTURE_WARNINGS === 'true') {
      captureMessage(message, 'warning', {
        tags: { source: 'logger' },
        extra: context,
      })
    }
  }

  error(message: string, error?: Error | unknown, context?: LogContext): void {
    const requestId = context?.requestId || this.requestId || generateRequestId()
    
    const errorContext = {
      ...context,
      requestId,
      ...(error instanceof Error && {
        error: {
          name: error.name,
          message: error.message,
          stack: process.env.NODE_ENV === "development" ? error.stack : undefined,
        },
      }),
    }

    // Use the provided message, or fallback to error message if no message provided
    const logMessage = message || (error instanceof Error ? error.message : String(error))
    this.log("error", logMessage, errorContext)

    // Capture in Sentry
    if (error instanceof Error) {
      captureException(error, {
        tags: { source: 'logger', requestId },
        extra: context,
        level: 'error',
      })
    } else {
      captureMessage(logMessage, 'error', {
        tags: { source: 'logger', requestId },
        extra: errorContext,
      })
    }
  }
}

export const logger = new Logger()

