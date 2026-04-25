/**
 * Sentry Edge Configuration
 * 
 * Error tracking for Edge runtime (middleware, edge functions)
 * 
 * Note: If you encounter build errors with Sentry, you can temporarily
 * comment out the import and init calls below.
 */

// Conditionally initialize Sentry only if DSN is provided
const dsn = process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN

// Skip Sentry initialization if no DSN is configured
// This prevents errors when Sentry is not needed
if (!dsn) {
  // Sentry disabled - no DSN provided
} else {
  // Initialize Sentry with error handling
  try {
    // @ts-ignore - Handle potential module loading issues
    const Sentry = require('@sentry/nextjs')
    
    if (Sentry && typeof Sentry.init === 'function') {
      Sentry.init({
        dsn,

        // Lower sample rate for edge (can be expensive)
        tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.05 : 1.0,

        debug: process.env.NODE_ENV === 'development',

        // Filter sensitive data
        beforeSend(event: any) {
          // Remove sensitive data from edge context
          if (event.request?.headers) {
            delete event.request.headers['authorization']
            delete event.request.headers['cookie']
          }

          return event
        },

        environment: process.env.NODE_ENV || 'development',
      })
    }
  } catch (error) {
    // Silently fail if Sentry cannot be initialized
    // This prevents build errors from breaking the application
    // The error is likely due to corrupted node_modules or version mismatch
  }
}

// Export empty object to make this a valid module
export {}
