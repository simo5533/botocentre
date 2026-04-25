/**
 * Sentry Server Configuration
 *
 * Error tracking and performance monitoring for server-side
 */

import * as Sentry from '@sentry/nextjs'

Sentry.init({
  dsn: process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN,

  // Adjust this value in production, or use tracesSampler for greater control
  tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,

  // Setting this option to true will print useful information to the console while you're setting up Sentry.
  debug: process.env.NODE_ENV === 'development',

  // Filter out sensitive data
  beforeSend(event, hint) {
    // Filter out sensitive information
    if (event.request) {
      // Remove sensitive headers
      if (event.request.headers) {
        delete event.request.headers['authorization']
        delete event.request.headers['cookie']
        delete event.request.headers['x-csrf-token']
      }

      // Remove sensitive query params
      if (event.request.query_string) {
        const params = new URLSearchParams(event.request.query_string)
        params.delete('password')
        params.delete('token')
        event.request.query_string = params.toString()
      }
    }

    // Filter sensitive user data
    if (event.user) {
      delete event.user.email
      delete event.user.ip_address
    }

    // Filter sensitive context
    if (event.contexts && event.contexts['request']) {
      const requestContext = event.contexts['request'] as { cookies?: any; headers?: any }
      if (requestContext.headers && 'authorization' in requestContext.headers) {
        delete requestContext.headers.authorization
      }
      if ('cookies' in requestContext) {
        delete requestContext.cookies
      }
    }

    return event
  },

  // Ignore certain errors
  ignoreErrors: [
    // Prisma errors (handle separately)
    'P2002', // Unique constraint
    'P2025', // Record not found
    // Validation errors (expected)
    'ValidationError',
    'ZodError',
    // Authentication errors (expected)
    'AuthenticationError',
    'Unauthorized',
  ],

  // Environment
  environment: process.env.NODE_ENV || 'development',

  // Release tracking
  release: process.env.SENTRY_RELEASE || process.env.NEXT_PUBLIC_SENTRY_RELEASE || undefined,

  // Server-side specific
  integrations: [
    // Add integrations as needed
  ],
})
