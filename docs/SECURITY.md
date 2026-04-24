# Security Guide

## Overview

This document outlines the security measures implemented in the Student Portal application.

## Authentication & Authorization

### Student Authentication
- **JWT Tokens**: Secure token-based authentication
- **HTTP-Only Cookies**: Tokens stored in HTTP-only cookies to prevent XSS attacks
- **Refresh Tokens**: Long-lived refresh tokens for session management

### Admin Authentication
- **JWT Tokens**: Admin-specific JWT tokens
- **HTTP-Only Cookies**: Secure cookie storage
- **Role-Based Access Control (RBAC)**: Role verification for admin routes

## CSRF Protection

### Implementation
- **Pattern**: Double-Submit Cookie
- **Location**: `lib/security/csrf.ts`
- **Middleware**: `lib/api/csrf-middleware.ts`

### How It Works
1. Server sets CSRF token in HTTP-only cookie
2. Client must send same token in header (`x-csrf-token`) or body (`csrfToken`)
3. Server validates both tokens match
4. Only state-changing requests (POST, PATCH, PUT, DELETE) require CSRF

### Current Status
- ✅ CSRF protection implemented
- ⚠️  Not yet applied to all routes (progressive rollout)
- 📝 Routes with CSRF: To be documented

### Applying CSRF to a Route

```typescript
import { validateCSRFMiddleware } from '@/lib/api/csrf-middleware'

export async function POST(req: NextRequest) {
  // Validate CSRF first
  const csrfError = await validateCSRFMiddleware(req)
  if (csrfError) return csrfError
  
  // ... rest of handler
}
```

### Client-Side Usage

```typescript
// Get CSRF token from cookie (set by server)
const csrfToken = document.cookie
  .split('; ')
  .find(row => row.startsWith('csrf-token='))
  ?.split('=')[1]

// Include in request headers
fetch('/api/endpoint', {
  method: 'POST',
  headers: {
    'x-csrf-token': csrfToken,
    'Content-Type': 'application/json',
  },
  credentials: 'include', // Important for cookies
  body: JSON.stringify(data),
})
```

## Audit Logging

### Implementation
- **Model**: `AuditLog` in Prisma schema
- **Location**: `lib/audit.ts`
- **Storage**: PostgreSQL database

### Logged Events

#### Authentication Events
- `LOGIN` - Successful login
- `LOGOUT` - User logout
- `LOGIN_FAILED` - Failed login attempt

#### Data Access Events
- `CREATE_STUDENT` - Student creation
- `UPDATE_STUDENT` - Student update
- `DELETE_STUDENT` - Student deletion
- `CREATE_ATTESTATION` - Attestation creation
- `UPDATE_ATTESTATION` - Attestation status change
- `CREATE_CHAT` - Chat message creation

### Fields Captured
- `actorType`: 'STUDENT' | 'ADMIN'
- `actorId`: ID of the actor
- `action`: Action performed
- `entityType`: Type of entity affected
- `entityId`: ID of entity affected
- `details`: Additional JSON details
- `ipAddress`: Client IP address
- `userAgent`: Client user agent
- `requestId`: Request correlation ID
- `status`: 'SUCCESS' | 'ERROR'
- `error`: Error message (if failed)

### Viewing Audit Logs

**Admin UI**: `/admin/audit-logs`

**API**: `GET /api/admin/audit-logs`
- Pagination: `?page=1&pageSize=20`
- Filters: `?actorType=ADMIN&action=CREATE_STUDENT&status=SUCCESS`

## Security Headers

### Next.js Configuration
Security headers are configured in `next.config.mjs`:

```javascript
async headers() {
  return [
    {
      source: '/:path*',
      headers: [
        {
          key: 'X-DNS-Prefetch-Control',
          value: 'on'
        },
        {
          key: 'Strict-Transport-Security',
          value: 'max-age=63072000; includeSubDomains; preload'
        },
        {
          key: 'X-Frame-Options',
          value: 'SAMEORIGIN'
        },
        {
          key: 'X-Content-Type-Options',
          value: 'nosniff'
        },
        {
          key: 'X-XSS-Protection',
          value: '1; mode=block'
        },
        {
          key: 'Referrer-Policy',
          value: 'origin-when-cross-origin'
        },
      ],
    },
  ]
}
```

## Rate Limiting

### Implementation
- **Location**: `lib/rate-limit-unified.ts`
- **Backend**: Redis (with in-memory fallback)

### Limits
- **Login**: 5 attempts per 15 minutes
- **Chat**: 20 requests per minute
- **Attestations**: 5 requests per minute

## Input Validation & Sanitization

### Validation
- **Zod Schemas**: Type-safe validation
- **Location**: `lib/validations.ts`

### Sanitization
- **XSS Prevention**: `lib/sanitize.ts`
- **HTML Escaping**: Applied to user input

## Database Security

### Connection
- **Connection Pooling**: Configured via `DATABASE_URL`
- **SSL**: Required in production (`?sslmode=require`)
- **Credentials**: Stored in environment variables

### Backup & Recovery
- **Scripts**: `scripts/db/backup.sh`, `scripts/db/restore.sh`
- **Documentation**: `docs/OPS.md`

## Dependency Security

### Automated Scanning
- **Dependabot**: `.github/dependabot.yml`
- **CodeQL**: GitHub Actions workflow
- **npm audit**: CI pipeline

### Manual Audits
```bash
npm audit
npm audit fix
```

## Environment Variables

### Required (Production)
- `DATABASE_URL`: PostgreSQL connection string
- `JWT_SECRET`: Minimum 32 characters
- `NODE_ENV`: 'production'

### Optional
- `OPENAI_API_KEY`: For AI features
- `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`: For caching
- `ALLOWED_ORIGIN`: CORS origin

### Security Notes
- ⚠️  Never commit `.env` files
- ⚠️  Use strong, unique `JWT_SECRET` in production
- ⚠️  Rotate secrets regularly
- ⚠️  Use secrets management service in production (AWS Secrets Manager, etc.)

## Security Best Practices

### Development
1. ✅ Use HTTPS in production
2. ✅ Validate all user input
3. ✅ Sanitize output to prevent XSS
4. ✅ Use parameterized queries (Prisma handles this)
5. ✅ Log security events (audit logs)
6. ✅ Implement rate limiting
7. ✅ Use secure password hashing (bcrypt)

### Production Checklist
- [ ] Enable HTTPS/TLS
- [ ] Configure CORS properly
- [ ] Set secure cookie flags
- [ ] Enable CSRF protection on all state-changing routes
- [ ] Review and rotate secrets
- [ ] Monitor audit logs
- [ ] Set up alerting for security events
- [ ] Regular dependency updates
- [ ] Database backups configured
- [ ] Access controls reviewed

## Incident Response

### If a Security Issue is Discovered

1. **Assess**: Determine severity and scope
2. **Contain**: Limit the impact (e.g., disable affected features)
3. **Remediate**: Fix the vulnerability
4. **Verify**: Test the fix
5. **Review**: Audit logs for unauthorized access
6. **Document**: Record the incident

### Security Contacts
- **Security Team**: security@example.com
- **On-Call**: See `docs/OPS.md`

## References

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Next.js Security](https://nextjs.org/docs/app/building-your-application/configuring/security-headers)
- [JWT Best Practices](https://datatracker.ietf.org/doc/html/rfc8725)

