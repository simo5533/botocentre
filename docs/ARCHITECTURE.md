# Architecture Documentation
## Student Portal App - Next.js 16 + Prisma + PostgreSQL

**Last Updated**: December 2024  
**Version**: 1.0

---

## Overview

Student Portal is a full-stack Next.js application providing a portal for students to manage their academic documents and interact with an AI assistant, plus an admin panel for administrative management.

**Tech Stack**:
- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes, Prisma ORM
- **Database**: PostgreSQL 16 (production), SQLite (dev option)
- **Cache**: Redis 7
- **AI**: OpenAI API (with local fallback)
- **Monitoring**: Sentry, Prometheus (planned), Grafana (planned)

---

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Client (Browser)                      │
│  Next.js App Router (SSR/SSG/CSR)                           │
│  - Student Dashboard                                         │
│  - Admin Panel                                               │
└────────────────────┬────────────────────────────────────────┘
                     │
                     │ HTTP/HTTPS
                     │
┌────────────────────▼────────────────────────────────────────┐
│                   Next.js Server                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  API Routes (app/api/*)                              │  │
│  │  - /api/auth/* (student auth)                        │  │
│  │  - /api/admin/* (admin auth + CRUD)                  │  │
│  │  - /api/chat (AI assistant)                          │  │
│  │  - /api/attestations (document generation)           │  │
│  │  - /api/rag/ingest (knowledge base)                  │  │
│  └──────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  Middleware (middleware.ts)                          │  │
│  │  - Admin route protection                            │  │
│  │  - CSRF protection (planned)                         │  │
│  └──────────────────────────────────────────────────────┘  │
└────────┬────────────────────────┬───────────────────────────┘
         │                        │
         │                        │
    ┌────▼────┐             ┌────▼────┐
    │ Postgres│             │  Redis  │
    │    DB   │             │  Cache  │
    └─────────┘             └─────────┘
         │
         │
    ┌────▼────┐
    │ OpenAI  │
    │   API   │
    └─────────┘
```

---

## Module Structure

### Core Modules (`lib/`)

#### Authentication (`lib/auth.ts`, `lib/admin-auth.ts`)
- **Student Auth**: JWT-based with HTTP-only cookies
- **Admin Auth**: Separate JWT system with role-based access
- **Token Management**: Generation, verification, refresh
- **Password Hashing**: bcryptjs (10 rounds)

#### Database (`lib/db.ts`)
- **Prisma Client**: Singleton pattern with connection pooling
- **Query Monitoring**: Slow query detection (dev: >100ms, prod: >500ms)
- **Error Handling**: Retry logic, graceful shutdown

#### Security (`lib/csrf.ts`, `lib/audit.ts`)
- **CSRF**: Double-Submit Cookie pattern (planned)
- **Audit Logging**: Action tracking for compliance
- **Input Sanitization**: XSS prevention

#### RAG System (`lib/rag/`)
- **Ingestion**: Document chunking and embedding generation
- **Retrieval**: Semantic search with hybrid (semantic + keyword)
- **Storage**: KnowledgeDocument and KnowledgeChunk models

#### AI Assistant (`lib/ai-assistant.ts`)
- **OpenAI Integration**: GPT-4o-mini with context injection
- **Fallback**: Local FAQ-based assistant
- **Tool Calling**: Actions (getStudentProfile, createAttestation)

---

## Data Flow

### Student Authentication Flow

```
1. Student submits login form (email + password)
   ↓
2. POST /api/auth/login
   ↓
3. Validate credentials (Prisma: Student.findUnique)
   ↓
4. Hash comparison (bcryptjs.compare)
   ↓
5. Generate JWT (lib/auth.ts: generateToken)
   ↓
6. Set HTTP-only cookie (NextResponse.cookies)
   ↓
7. Return student data (exclude password)
```

### Chat Flow (with RAG)

```
1. Student sends message
   ↓
2. POST /api/chat
   ↓
3. Authenticate (requireAuth → JWT verification)
   ↓
4. Retrieve student context (Prisma: Student.findUnique)
   ↓
5. RAG Retrieval (lib/rag/retrieval.ts):
   - Generate query embedding
   - Semantic search (KnowledgeChunk)
   - Hybrid search (semantic + keyword)
   ↓
6. Build context:
   - Student info (name, filiere, annee)
   - Relevant chunks (top 5)
   - Conversation history (last 10 messages)
   ↓
7. OpenAI API call:
   - Inject context
   - Generate response
   - Include citations
   ↓
8. Save messages (Prisma: ChatMessage.createMany)
   ↓
9. Return response to client
```

### Attestation Generation Flow

```
1. Student requests attestation
   ↓
2. POST /api/attestations
   ↓
3. Authenticate (requireAuth)
   ↓
4. Create AttestationRequest (status: EN_COURS)
   ↓
5. Generate PDF (lib/pdf-generator.ts):
   - Template (EMSI format)
   - Student data
   - QR code (verification)
   ↓
6. Upload PDF (storage - local/S3)
   ↓
7. Update AttestationRequest (downloadUrl, status: TERMINEE)
   ↓
8. Return attestation data
```

### Admin CRUD Flow

```
1. Admin action (e.g., update student)
   ↓
2. Middleware: requireAdmin() (JWT verification + role check)
   ↓
3. RBAC Check (lib/admin/rbac.ts):
   - Verify permissions
   - Audit log entry (planned)
   ↓
4. Execute operation (Prisma)
   ↓
5. Audit Log (lib/audit.ts):
   - Log action, entity, IP, userAgent
   ↓
6. Return result
```

---

## Database Schema

### Models

#### Student
- `id` (Int, PK)
- `email` (String, unique)
- `password` (String, hashed)
- `firstName`, `lastName`
- `filiere`, `annee`
- `createdAt`, `updatedAt`
- Relations: `attestations[]`, `messages[]`

#### Admin
- `id` (Int, PK)
- `email` (String, unique)
- `password` (String, hashed)
- `firstName`, `lastName`
- `role` (String: "ADMIN" | "SUPER_ADMIN")
- `isActive` (Boolean)
- `createdAt`, `updatedAt`

#### AttestationRequest
- `id` (Int, PK)
- `studentId` (Int, FK → Student)
- `status` (String: "EN_COURS" | "TERMINEE" | "ANNULEE")
- `downloadUrl` (String?, nullable)
- `createdAt`, `updatedAt`

#### ChatMessage
- `id` (Int, PK)
- `studentId` (Int, FK → Student)
- `sender` (String: "USER" | "ASSISTANT")
- `text` (String)
- `createdAt`

#### KnowledgeDocument (RAG)
- `id` (Int, PK)
- `title`, `content`, `category`
- `source` (String?, URL)
- `metadata` (Json?, nullable)
- `createdAt`, `updatedAt`
- Relations: `chunks[]`

#### KnowledgeChunk (RAG)
- `id` (Int, PK)
- `documentId` (Int, FK → KnowledgeDocument)
- `content` (String)
- `chunkIndex` (Int)
- `embedding` (String?, JSON-encoded vector)
- `metadata` (Json?, nullable)
- `createdAt`

#### AuditLog
- `id` (Int, PK)
- `actorType` (String: "STUDENT" | "ADMIN")
- `actorId` (Int)
- `action` (String)
- `entityType` (String?)
- `entityId` (Int?)
- `details` (Json?, nullable)
- `ipAddress` (String?)
- `userAgent` (String?)
- `requestId` (String?)
- `status` (String: "SUCCESS" | "ERROR")
- `error` (String?, nullable)
- `createdAt`

### Indexes

- Student: `email` (unique), `[filiere, annee]`, `createdAt`
- Admin: `email` (unique)
- AttestationRequest: `studentId`, `[status, createdAt]`
- ChatMessage: `[studentId, createdAt]`
- KnowledgeDocument: `category`
- KnowledgeChunk: `documentId`
- AuditLog: `[actorType, actorId, createdAt]`, `[entityType, entityId]`, `requestId`

---

## Authentication & Authorization

### Student Authentication

**Method**: JWT with HTTP-only cookies

**Flow**:
1. Login → JWT generated → Set cookie (`auth-token`)
2. Subsequent requests → Cookie sent → JWT verified
3. Logout → Cookie cleared

**Security**:
- Password hashed with bcryptjs (10 rounds)
- JWT signed with `JWT_SECRET` (min 32 chars in prod)
- Cookies: `HttpOnly`, `Secure` (prod), `SameSite=Strict`

### Admin Authentication

**Method**: JWT with HTTP-only cookies (separate from student)

**Flow**:
1. Login → Admin JWT generated → Set cookie (`admin-auth-token`)
2. Middleware protection: `/admin/*` routes
3. `requireAdmin()` → JWT verification + role check

**RBAC**:
- Roles: `ADMIN`, `SUPER_ADMIN`
- Permissions: Defined in `lib/admin/rbac.ts`
- Audit: All admin actions logged (planned)

---

## RAG Pipeline

### Ingestion

```
Document → Chunking → Embedding Generation → Storage
```

1. **Document Input**: Title, content, category, source
2. **Chunking** (`lib/rag/chunking.ts`):
   - Smart chunking (paragraph-based)
   - Chunk size: 1000 chars, overlap: 200 chars
3. **Embedding** (`lib/rag/embeddings.ts`):
   - OpenAI: `text-embedding-3-small` (1536 dims)
   - Stored as JSON string in DB
4. **Storage**: KnowledgeDocument + KnowledgeChunk records

### Retrieval

```
Query → Embedding → Semantic Search → Hybrid Scoring → Top Chunks
```

1. **Query Embedding**: Generate embedding for user query
2. **Semantic Search**: Cosine similarity with chunk embeddings
3. **Hybrid Search**: 70% semantic + 30% keyword
4. **Filtering**: Min score threshold (0.5), category filter
5. **Result**: Top 5 chunks with citations

### Integration in Chat

- Retrieval runs before OpenAI call
- Top chunks injected as context
- Citations included in response
- Fallback to local FAQ if retrieval fails

---

## PDF Generation Flow

### Process

1. **Request**: Student creates attestation request
2. **Status**: `EN_COURS` → Admin reviews → `TERMINEE`
3. **Generation**:
   - Template: EMSI format
   - Data: Student info (from DB)
   - QR Code: Verification URL (`/verify/attestation/[id]`)
4. **Storage**: Local filesystem or S3 (configurable)
5. **Download**: Signed URL with expiry

### Verification

- QR code links to `/verify/attestation/[id]`
- Public endpoint (no auth required)
- Displays attestation details
- Verifies authenticity

---

## API Design

### Response Format

**Success**:
```json
{
  "success": true,
  "data": { ... },
  "timestamp": "2024-12-01T00:00:00.000Z"
}
```

**Error**:
```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE",
  "fields": { ... } // Optional, for validation errors
}
```

### Authentication

- **Student APIs**: Cookie `auth-token` (JWT)
- **Admin APIs**: Cookie `admin-auth-token` (JWT)
- **Public APIs**: `/api/health`, `/verify/attestation/[id]`

### Rate Limiting

- Chat: 10 requests/minute
- Auth: 5 login attempts/minute
- General: 100 requests/minute

---

## Security Considerations

### Input Validation

- All inputs validated with Zod schemas
- SQL injection prevented by Prisma (parameterized queries)
- XSS prevented by React (auto-escaping) + sanitization

### CSRF Protection (Planned)

- Double-Submit Cookie pattern
- Token in header: `X-CSRF-Token`
- Applied to all state-changing routes

### Audit Logging (Planned)

- All admin actions logged
- Authentication events logged
- Sensitive operations logged
- IP, userAgent, requestId tracked

---

## Performance Optimizations

### Database

- Connection pooling (Prisma)
- Indexes on frequently queried fields
- Select specific fields (not `SELECT *`)
- Transactions for related operations

### Caching

- Redis for:
  - Session data
  - Frequently accessed data (student lists, stats)
  - RAG embeddings (planned)
- Cache invalidation on writes

### Frontend

- Dynamic imports for heavy components
- `next/image` for optimized images
- Static generation where possible
- Code splitting

---

## Deployment Architecture

### Development

```
npm run dev → Next.js dev server → SQLite (or PostgreSQL via Docker)
```

### Production

```
Vercel/Node.js Server
  ↓
Next.js (standalone output)
  ↓
PostgreSQL (managed service or Docker)
  ↓
Redis (managed service or Docker)
```

### Docker Compose (Local/Staging)

- `postgres`: PostgreSQL 16
- `redis`: Redis 7
- `app`: Next.js app (optional)
- `prometheus`: Metrics (planned)
- `grafana`: Dashboards (planned)

---

## Monitoring & Observability

### Current

- **Sentry**: Error tracking
- **Structured Logging**: `lib/logger.ts`
- **Request IDs**: Trace requests across services

### Planned

- **Prometheus**: Metrics endpoint `/api/metrics`
- **Grafana**: Dashboards for API, DB, business metrics
- **Alerts**: 5xx spikes, latency, auth failures

---

## Future Considerations

- Multi-tenancy (if needed)
- WebSocket for real-time notifications
- GraphQL API (alternative to REST)
- Microservices split (if scale requires)
- CDN for static assets
- Edge functions for global distribution

---

## Glossary

- **RAG**: Retrieval-Augmented Generation
- **RBAC**: Role-Based Access Control
- **CSRF**: Cross-Site Request Forgery
- **JWT**: JSON Web Token
- **SSR**: Server-Side Rendering
- **SSG**: Static Site Generation
- **CSR**: Client-Side Rendering

