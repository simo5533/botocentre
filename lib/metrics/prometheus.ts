/**
 * Prometheus Metrics
 * 
 * Collects and exposes application metrics for monitoring
 */

import { Registry, Counter, Histogram, Gauge, collectDefaultMetrics } from 'prom-client'

// Create a registry
export const register = new Registry()

// Collect default Node.js metrics (CPU, memory, event loop, etc.)
collectDefaultMetrics({ register })

// HTTP Request Metrics
export const httpRequestDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status'],
  buckets: [0.1, 0.5, 1, 2, 5, 10, 30],
  registers: [register],
})

export const httpRequestsTotal = new Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status'],
  registers: [register],
})

// Authentication Metrics
export const authFailuresTotal = new Counter({
  name: 'auth_failures_total',
  help: 'Total number of authentication failures',
  labelNames: ['type', 'reason'], // type: 'student' | 'admin', reason: 'invalid_credentials' | 'token_expired' | etc.
  registers: [register],
})

export const authSuccessTotal = new Counter({
  name: 'auth_success_total',
  help: 'Total number of successful authentications',
  labelNames: ['type'],
  registers: [register],
})

// Chat/RAG Metrics
export const chatRequestsTotal = new Counter({
  name: 'chat_requests_total',
  help: 'Total number of chat requests',
  labelNames: ['mode'], // mode: 'openai' | 'fallback' | 'local'
  registers: [register],
})

export const ragRetrievalDuration = new Histogram({
  name: 'rag_retrieval_duration_seconds',
  help: 'Duration of RAG retrieval in seconds',
  labelNames: ['status'],
  buckets: [0.1, 0.5, 1, 2, 5],
  registers: [register],
})

export const ragRetrievalTotal = new Counter({
  name: 'rag_retrieval_total',
  help: 'Total number of RAG retrievals',
  labelNames: ['status'], // status: 'success' | 'failure'
  registers: [register],
})

// Database Metrics
export const dbQueryDuration = new Histogram({
  name: 'db_query_duration_seconds',
  help: 'Duration of database queries in seconds',
  labelNames: ['model', 'operation'],
  buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5],
  registers: [register],
})

// Process Metrics (Gauges)
export const processMemoryUsage = new Gauge({
  name: 'process_memory_usage_bytes',
  help: 'Process memory usage in bytes',
  labelNames: ['type'], // type: 'heapUsed' | 'heapTotal' | 'external' | 'rss'
  registers: [register],
})

export const processUptime = new Gauge({
  name: 'process_uptime_seconds',
  help: 'Process uptime in seconds',
  registers: [register],
})

// Update process metrics periodically
if (typeof process !== 'undefined') {
  setInterval(() => {
    const usage = process.memoryUsage()
    processMemoryUsage.set({ type: 'heapUsed' }, usage.heapUsed)
    processMemoryUsage.set({ type: 'heapTotal' }, usage.heapTotal)
    processMemoryUsage.set({ type: 'external' }, usage.external)
    processMemoryUsage.set({ type: 'rss' }, usage.rss)
    processUptime.set(process.uptime())
  }, 5000) // Update every 5 seconds
}

/**
 * Record HTTP request metrics
 */
export function recordHttpRequest(
  method: string,
  route: string,
  status: number,
  duration: number
): void {
  httpRequestsTotal.inc({ method, route, status: status.toString() })
  httpRequestDuration.observe({ method, route, status: status.toString() }, duration / 1000)
}

/**
 * Record authentication failure
 */
export function recordAuthFailure(type: 'student' | 'admin', reason: string): void {
  authFailuresTotal.inc({ type, reason })
}

/**
 * Record authentication success
 */
export function recordAuthSuccess(type: 'student' | 'admin'): void {
  authSuccessTotal.inc({ type })
}

/**
 * Record chat request
 */
export function recordChatRequest(mode: 'openai' | 'fallback' | 'local'): void {
  chatRequestsTotal.inc({ mode })
}

/**
 * Record RAG retrieval
 */
export function recordRagRetrieval(duration: number, status: 'success' | 'failure'): void {
  ragRetrievalTotal.inc({ status })
  ragRetrievalDuration.observe({ status }, duration / 1000)
}

/**
 * Record database query
 */
export function recordDbQuery(model: string, operation: string, duration: number): void {
  dbQueryDuration.observe({ model, operation }, duration / 1000)
}

