/**
 * Next.js Instrumentation
 * 
 * This file is executed when the Next.js server starts
 * Used to initialize Sentry and other monitoring tools
 */

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    // Server-side initialization
    try {
      await import('./sentry.server.config')
    } catch (error) {
      console.warn('Failed to load Sentry server config:', error)
    }
  }

  if (process.env.NEXT_RUNTIME === 'edge') {
    // Edge runtime initialization
    try {
      await import('./sentry.edge.config')
    } catch (error) {
      console.warn('Failed to load Sentry edge config:', error)
    }
  }
}

