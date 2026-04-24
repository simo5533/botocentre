# Sentry Setup Guide

## Overview

Sentry is integrated for error tracking and performance monitoring across client, server, and edge runtimes.

## Configuration

### Environment Variables

Add these to your `.env` file:

```env
# Sentry DSN (get from https://sentry.io)
NEXT_PUBLIC_SENTRY_DSN=https://your-dsn@sentry.io/project-id
SENTRY_DSN=https://your-dsn@sentry.io/project-id

# Optional: Release tracking
NEXT_PUBLIC_SENTRY_RELEASE=1.0.0
SENTRY_RELEASE=1.0.0

# Optional: Capture warnings
SENTRY_CAPTURE_WARNINGS=false
```

### Setup Steps

1. **Create a Sentry account** at https://sentry.io
2. **Create a new project** (Next.js)
3. **Copy the DSN** from project settings
4. **Add DSN to `.env`** file
5. **Install dependencies** (already in package.json):
   ```bash
   npm install
   ```

## Usage

### In API Routes

```typescript
import { captureException, captureMessage } from '@/lib/sentry'
import { logger } from '@/lib/logger'

export async function POST(req: NextRequest) {
  try {
    // Your code
  } catch (error) {
    // Automatic capture via logger
    logger.error('API Error', error, { route: '/api/example' })
    
    // Or manual capture
    captureException(error, {
      tags: { route: '/api/example' },
      extra: { userId: 123 },
    })
  }
}
```

### In Client Components

```typescript
'use client'

import { captureException } from '@/lib/sentry'

export function MyComponent() {
  const handleError = (error: Error) => {
    captureException(error, {
      tags: { component: 'MyComponent' },
    })
  }
  
  // ...
}
```

### Request ID Correlation

Request IDs are automatically generated and included in all logs and Sentry events:

```typescript
import { logger } from '@/lib/logger'
import { getRequestId } from '@/lib/request-id'

const requestId = getRequestId(request)
logger.setRequestId(requestId)
```

## Features

### Automatic Error Tracking

- All unhandled errors are automatically captured
- Stack traces included
- Request context attached

### Performance Monitoring

- Transaction sampling (10% in production, 100% in dev)
- Slow queries tracked
- API route performance

### Session Replay

- User sessions recorded (10% in production, 100% in dev)
- Full replay on errors

### Data Privacy

- Sensitive data automatically filtered:
  - Authorization headers
  - Cookies
  - Passwords
  - Tokens
  - Email addresses
  - IP addresses

### Ignored Errors

Common browser/extension errors are ignored:
- Browser extension errors
- ResizeObserver errors
- Network errors (can be noisy)

## Testing

### Test Error Capture

```typescript
import { captureException } from '@/lib/sentry'

// This will appear in Sentry
captureException(new Error('Test error'), {
  tags: { test: true },
})
```

### Test Performance

```typescript
import { startTransaction } from '@/lib/sentry'

const transaction = startTransaction('test-operation', 'custom')
// ... your code ...
transaction.finish()
```

## Production Considerations

1. **Sample Rates**: Adjust in `sentry.*.config.ts`:
   - `tracesSampleRate`: 0.1 (10%) for production
   - `replaysSessionSampleRate`: 0.1 (10%) for production

2. **Release Tracking**: Set `SENTRY_RELEASE` to track versions

3. **Source Maps**: Sentry will automatically upload source maps during build

4. **Alerts**: Configure alerts in Sentry dashboard for:
   - Error rate spikes
   - Performance degradation
   - New error types

## Troubleshooting

### Errors not appearing

1. Check DSN is set correctly
2. Check network connectivity
3. Check Sentry project is active
4. Check browser console for Sentry errors

### Too many events

1. Adjust sample rates
2. Add more errors to `ignoreErrors`
3. Use `beforeSend` to filter events

### Performance impact

1. Reduce sample rates
2. Disable session replay if not needed
3. Use `tracesSampler` for fine-grained control

## Resources

- [Sentry Next.js Docs](https://docs.sentry.io/platforms/javascript/guides/nextjs/)
- [Sentry Dashboard](https://sentry.io)
- [Best Practices](https://docs.sentry.io/product/best-practices/)

