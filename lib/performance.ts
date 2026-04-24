/**
 * Performance Monitoring Utilities
 * 
 * Track and monitor performance metrics
 */

import { logger } from './logger'

export interface PerformanceMetric {
  name: string
  value: number
  unit: 'ms' | 'bytes' | 'count'
  timestamp: Date
  tags?: Record<string, string>
}

const metrics: PerformanceMetric[] = []

/**
 * Track a performance metric
 */
export function trackMetric(
  name: string,
  value: number,
  unit: 'ms' | 'bytes' | 'count' = 'ms',
  tags?: Record<string, string>
): void {
  const metric: PerformanceMetric = {
    name,
    value,
    unit,
    timestamp: new Date(),
    tags,
  }

  metrics.push(metric)

  // Log in development
  if (process.env.NODE_ENV === 'development') {
    logger.debug(`[Performance] ${name}: ${value}${unit}`, tags)
  }

  // Send to Sentry in production (if available)
  if (process.env.NODE_ENV === 'production') {
    try {
      const { captureMessage } = require('./sentry')
      captureMessage(`Performance: ${name}`, 'info', {
        extra: { value, unit, tags },
      })
    } catch {
      // Sentry not available, continue
    }
  }
}

/**
 * Measure execution time of a function
 */
export async function measureTime<T>(
  name: string,
  fn: () => Promise<T>,
  tags?: Record<string, string>
): Promise<T> {
  const start = Date.now()
  try {
    const result = await fn()
    const duration = Date.now() - start
    trackMetric(name, duration, 'ms', tags)
    return result
  } catch (error) {
    const duration = Date.now() - start
    trackMetric(`${name}_error`, duration, 'ms', { ...tags, error: 'true' })
    throw error
  }
}

/**
 * Get performance metrics
 */
export function getMetrics(
  name?: string,
  since?: Date
): PerformanceMetric[] {
  let filtered = metrics

  if (name) {
    filtered = filtered.filter((m) => m.name === name)
  }

  if (since) {
    filtered = filtered.filter((m) => m.timestamp >= since)
  }

  return filtered
}

/**
 * Get average metric value
 */
export function getAverageMetric(
  name: string,
  since?: Date
): number | null {
  const relevant = getMetrics(name, since)
  if (relevant.length === 0) return null

  const sum = relevant.reduce((acc, m) => acc + m.value, 0)
  return sum / relevant.length
}

