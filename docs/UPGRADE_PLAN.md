# Production-Grade Upgrade Plan
## Student Portal App - Next.js 16 + Prisma + PostgreSQL

**Date**: December 2024  
**Target**: Production-ready with excellent maintainability, tests, security, observability

---

## 📋 PHASE 0 - REPO AUDIT (COMPLETED)

### Current Findings

#### ✅ What Exists

**Architecture & Stack**:
- ✅ Next.js 16 (App Router) with TypeScript
- ✅ Prisma ORM configured (but schema missing - CRITICAL)
- ✅ Docker Compose with PostgreSQL 16 + Redis 7
- ✅ Sentry configured for error tracking
- ✅ Jest + Playwright test setup
- ✅ ESLint + Prettier + Husky
- ✅ GitHub Actions CI/CD workflows (basic)

**Backend APIs**:
- ✅ 20+ API routes (auth, admin, chat, attestations, RAG)
- ✅ JWT authentication (student + admin)
- ✅ RBAC for admin
- ✅ Rate limiting (basic)
- ✅ Logging infrastructure

**Frontend**:
- ✅ 50+ React components
- ✅ Admin dashboard (6 pages)
- ✅ Student dashboard
- ✅ Modern UI (Tailwind, Radix UI, Framer Motion)

**Code Quality**:
- ✅ TypeScript strict mode
- ✅ ESLint + Prettier
- ✅ Pre-commit hooks (Husky)

#### ❌ What's Missing (Critical)

**Database**:
- ❌ **PRISMA SCHEMA MISSING** - `prisma/` directory doesn't exist (CRITICAL)
- ❌ No migrations checked in
- ❌ No seed script structure
- ❌ No database backup strategy

**Security**:
- ⚠️ CSRF scaffolding exists but not integrated in routes
- ⚠️ Audit logging scaffolding exists but no `AuditLog` model
- ⚠️ No security scanning in CI

**Tests**:
- ❌ No `__tests__/` directory structure
- ⚠️ Test coverage threshold at 50% (target: 85%+)
- ❌ No integration tests for APIs
- ❌ No E2E tests implemented (Playwright configured but no tests)

**Documentation**:
- ❌ No OpenAPI/Swagger docs
- ❌ No `.env.example` file
- ⚠️ Architecture docs missing (150+ markdown files exist but need consolidation)

**Monitoring**:
- ⚠️ Sentry configured but no custom metrics
- ❌ No Prometheus metrics endpoint
- ❌ No Grafana dashboards
- ❌ No structured alerting

**Infrastructure**:
- ⚠️ Docker Compose exists but no backup scripts
- ❌ No health check endpoints for DB/Redis
- ❌ No production deployment docs

---

## 🎯 UPGRADE CHECKLIST

### PHASE 1 - CRITICAL "PRODUCTION READINESS" (Weeks 1-2)

#### A) DATABASE / PRISMA HARDENING

- [ ] **1.1** Create `prisma/schema.prisma` with all models:
  - [ ] Student (id, email, password, firstName, lastName, filiere, annee, createdAt, updatedAt)
  - [ ] Admin (id, email, password, firstName, lastName, role, isActive, createdAt, updatedAt)
  - [ ] AttestationRequest (id, studentId, status, downloadUrl, createdAt, updatedAt)
  - [ ] ChatMessage (id, studentId, sender, text, createdAt)
  - [ ] KnowledgeDocument (id, title, content, category, source, metadata, createdAt, updatedAt)
  - [ ] KnowledgeChunk (id, documentId, content, chunkIndex, embedding, metadata, createdAt)
  - [ ] AuditLog (id, actorType, actorId, action, entityType, entityId, details, ipAddress, userAgent, requestId, createdAt)

- [ ] **1.2** Add proper indexes:
  - [ ] Student: email (unique), filiere+annee, createdAt
  - [ ] Admin: email (unique)
  - [ ] AttestationRequest: studentId, status+createdAt
  - [ ] ChatMessage: studentId+createdAt
  - [ ] KnowledgeDocument: category
  - [ ] KnowledgeChunk: documentId
  - [ ] AuditLog: actorType+actorId+createdAt, entityType+entityId, requestId

- [ ] **1.3** Configure PostgreSQL as primary:
  - [ ] Update `docker-compose.yml` with proper postgres service
  - [ ] Create initial migration: `prisma migrate dev --name init`
  - [ ] Document DATABASE_URL format for dev/prod
  - [ ] Add connection pooling configuration

- [ ] **1.4** Create seed script (`prisma/seed.ts`):
  - [ ] Idempotent seed function
  - [ ] Demo student account
  - [ ] Admin account
  - [ ] Sample attestations
  - [ ] Sample knowledge documents
  - [ ] Run via `npm run prisma:seed`

- [ ] **1.5** Database backup strategy:
  - [ ] Create `scripts/db/backup.sh` (pg_dump + rotation)
  - [ ] Create `scripts/db/restore.sh`
  - [ ] Document in `docs/OPS.md`
  - [ ] Add optional cron container or host cron instructions

- [ ] **1.6** Database safety:
  - [ ] Verify connection pooling in Prisma config
  - [ ] Add slow query logging (threshold-based)
  - [ ] Add query timeout configuration

#### B) SECURITY FINALIZATION

- [ ] **1.7** CSRF Protection (Complete Implementation):
  - [ ] Choose pattern: Double-Submit Cookie (recommended for cookie-based auth)
  - [ ] Complete `lib/security/csrf.ts` with:
    - [ ] Token generation (crypto-secure)
    - [ ] Token validation
    - [ ] Token rotation policy
    - [ ] SameSite cookie compatibility
  - [ ] Create middleware: `lib/middleware/csrf.ts`
  - [ ] Apply to all state-changing routes (POST/PATCH/PUT/DELETE):
    - [ ] `/api/auth/*` (except GET)
    - [ ] `/api/attestations/*` (POST, PATCH)
    - [ ] `/api/admin/*` (all state-changing)
    - [ ] `/api/chat` (POST)
    - [ ] `/api/rag/ingest` (POST)
  - [ ] Add CSRF tests:
    - [ ] Missing token → 403
    - [ ] Invalid token → 403
    - [ ] Cross-origin behavior
    - [ ] Safe exceptions (GET, HEAD, OPTIONS)

- [ ] **1.8** AuditLog Model + Middleware:
  - [ ] Add `AuditLog` model to Prisma schema
  - [ ] Create migration
  - [ ] Complete `lib/audit.ts` implementation (uncomment Prisma code)
  - [ ] Create audit middleware: `lib/middleware/audit.ts`
  - [ ] Log admin actions:
    - [ ] Login/logout (admin + student)
    - [ ] CRUD students
    - [ ] Attestation status changes
    - [ ] KB changes
    - [ ] Any sensitive endpoints
  - [ ] Capture: actorType, actorId, action, entityType, entityId, IP, UA, requestId, status, error
  - [ ] Create admin endpoint: `/api/admin/audit-logs` (GET with pagination + filters + RBAC)
  - [ ] Create admin UI page: `/admin/audit-logs` (search/filter, table, detail drawer)
  - [ ] Add API integration tests for audit creation and RBAC

- [ ] **1.9** Security Scanning:
  - [ ] Enable Dependabot (check `.github/dependabot.yml`)
  - [ ] Add GitHub Actions job: CodeQL
  - [ ] Add GitHub Actions job: npm audit (fail on critical)
  - [ ] Add security headers verification tests

#### C) TESTS TO 85%+

- [ ] **1.10** Test Infrastructure:
  - [ ] Verify Jest config (coverage threshold → 85%)
  - [ ] Create `__tests__/` directory structure
  - [ ] Set up test database (PostgreSQL via Testcontainers or docker-compose test service)
  - [ ] Add test utilities: `__tests__/helpers/`

- [ ] **1.11** Unit Tests:
  - [ ] `lib/auth.test.ts` (JWT, password hashing)
  - [ ] `lib/admin-auth.test.ts`
  - [ ] `lib/csrf.test.ts`
  - [ ] `lib/audit.test.ts`
  - [ ] `lib/api-response.test.ts`
  - [ ] `lib/rate-limit.test.ts`
  - [ ] `lib/sanitize.test.ts`
  - [ ] Components (critical ones): ChatAssistant, AttestationPanel, AdminShell

- [ ] **1.12** Integration Tests (API Routes):
  - [ ] `__tests__/api/auth/login.test.ts`
  - [ ] `__tests__/api/auth/logout.test.ts`
  - [ ] `__tests__/api/auth/me.test.ts`
  - [ ] `__tests__/api/admin/auth/login.test.ts`
  - [ ] `__tests__/api/admin/students.test.ts` (CRUD)
  - [ ] `__tests__/api/admin/attestations.test.ts`
  - [ ] `__tests__/api/attestations.test.ts` (create, list, download)
  - [ ] `__tests__/api/chat.test.ts` (mock OpenAI, test fallback)

- [ ] **1.13** E2E Tests (Playwright):
  - [ ] `__tests__/e2e/login.spec.ts` (student login → dashboard)
  - [ ] `__tests__/e2e/admin-login.spec.ts` (admin login → dashboard)
  - [ ] `__tests__/e2e/attestations.spec.ts` (create attestation flow)
  - [ ] `__tests__/e2e/chat.spec.ts` (chat interaction)

- [ ] **1.14** CI Test Gates:
  - [ ] Update `.github/workflows/ci.yml`:
    - [ ] Fail if coverage < 85%
    - [ ] Run integration tests with test DB
    - [ ] Run E2E tests (Playwright)
    - [ ] Cache node_modules and Playwright browsers

---

### PHASE 2 - IMPORTANT "ENGINEERING EXCELLENCE" (Weeks 3-4)

#### A) OBSERVABILITY

- [ ] **2.1** Prometheus Metrics:
  - [ ] Install `prom-client`
  - [ ] Create `/api/metrics` endpoint (protected: token or internal network)
  - [ ] Add counters: `http_requests_total`, `auth_failures_total`, `chat_requests_total`
  - [ ] Add histograms: `http_request_duration_seconds`, `db_query_duration_seconds`, `rag_retrieval_duration_seconds`
  - [ ] Add gauges: `process_memory_bytes`, `event_loop_lag_seconds`

- [ ] **2.2** Grafana Dashboards:
  - [ ] Create `ops/grafana/dashboards/api-metrics.json`
  - [ ] Create `ops/grafana/dashboards/database-metrics.json`
  - [ ] Create `ops/grafana/dashboards/business-metrics.json`

- [ ] **2.3** Docker Compose Updates:
  - [ ] Add `prometheus` service (config: `ops/prometheus/prometheus.yml`)
  - [ ] Add `grafana` service (with dashboards)
  - [ ] Configure scraping from app

- [ ] **2.4** Prometheus Alerts:
  - [ ] Create `ops/prometheus/alerts.yml`:
    - [ ] 5xx spike (>5% for 5min)
    - [ ] Latency p95 > 1s
    - [ ] Auth failures spike (>10/min)
    - [ ] DB connection pool exhaustion
  - [ ] Add alertmanager config (optional)

- [ ] **2.5** Improved Logging:
  - [ ] Ensure structured logger (check `lib/logger.ts`)
  - [ ] Add requestId propagation (middleware)
  - [ ] Add standard fields: timestamp, level, requestId, userId, action
  - [ ] Add log redaction for secrets/tokens

#### B) OPENAPI / SWAGGER

- [ ] **2.6** OpenAPI Generation:
  - [ ] Install `@asteasolutions/zod-to-openapi` or similar
  - [ ] Create `lib/openapi/generator.ts`
  - [ ] Create OpenAPI spec from existing Zod schemas
  - [ ] Serve at `/api/docs` (Swagger UI or Redoc)
  - [ ] Document endpoints: auth, admin, attestations, chat, rag ingest

- [ ] **2.7** CI Integration:
  - [ ] Add CI step: generate OpenAPI spec (fail if breaks)
  - [ ] Add OpenAPI validation

#### C) CI/CD QUALITY GATES

- [ ] **2.8** GitHub Actions Updates:
  - [ ] Verify `.github/workflows/ci.yml`:
    - [ ] Jobs: lint, typecheck, unit+integration tests (coverage), e2e, build
    - [ ] Caching: node_modules, Playwright browsers
  - [ ] Add required checks (branch protection):
    - [ ] Coverage >= 85%
    - [ ] Typecheck passes
    - [ ] Lint passes
    - [ ] Build succeeds
  - [ ] Add security scanning job (CodeQL, npm audit)

- [ ] **2.9** Docker Build (Optional):
  - [ ] Multi-stage Dockerfile
  - [ ] Minimal image (alpine)
  - [ ] Non-root user
  - [ ] Health checks

---

### PHASE 3 - "MAKE IT IMPRESSIVE" (Weeks 5-6)

#### A) PERFORMANCE / MAINTAINABILITY

- [ ] **3.1** Caching Strategy:
  - [ ] Cache read-heavy admin lists (Redis, short TTL)
  - [ ] Cache invalidation on writes
  - [ ] Cache chat suggestions, KB docs

- [ ] **3.2** Bundle Optimization:
  - [ ] Verify dynamic imports for heavy components
  - [ ] Ensure `next/image` usage
  - [ ] Add caching headers for static assets

- [ ] **3.3** Service Layer Boundaries:
  - [ ] Create `lib/services/` directory:
    - [ ] `student.service.ts`
    - [ ] `admin.service.ts`
    - [ ] `attestation.service.ts`
    - [ ] `chat.service.ts`
  - [ ] Move API route logic to services
  - [ ] Keep routes thin (validation + service call)

- [ ] **3.4** Repository Pattern:
  - [ ] Create `lib/repositories/`:
    - [ ] `student.repository.ts`
    - [ ] `admin.repository.ts`
    - [ ] `attestation.repository.ts`
  - [ ] Centralize DB operations

- [ ] **3.5** Error Taxonomy:
  - [ ] Create `lib/errors.ts` with standard `ApiError` class
  - [ ] Error codes, HTTP status mapping
  - [ ] Consistent response envelope
  - [ ] RequestId in errors

#### B) AI / RAG QUALITY

- [ ] **3.6** Retrieval Evaluation:
  - [ ] Create `__tests__/rag/evaluation.test.ts`
  - [ ] Add JSON dataset: Q/A + expected sources
  - [ ] Automated test: retrieval returns relevant chunks (score > threshold)

- [ ] **3.7** RAG Guardrails:
  - [ ] Prompt injection prevention in retrieved docs
  - [ ] Strip dangerous patterns, system override attempts
  - [ ] Safe citation format (chunk/source IDs)

- [ ] **3.8** Cost & Latency Controls:
  - [ ] Cache embeddings / retrieval results
  - [ ] Timeout + fallback policies
  - [ ] Metrics: fallback rate, embedding generation time

---

## ⚠️ RISKS & ROLLBACK STRATEGY

### High Risk Changes

1. **Database Schema Creation**:
   - **Risk**: Breaking existing data (if any)
   - **Mitigation**: Create schema from code analysis, test thoroughly
   - **Rollback**: Keep backup before migration, document rollback SQL

2. **CSRF Implementation**:
   - **Risk**: Breaking existing API consumers
   - **Mitigation**: Feature flag, gradual rollout, backward compatibility
   - **Rollback**: Remove CSRF middleware, revert route changes

3. **Test Coverage Increase**:
   - **Risk**: Finding bugs that break functionality
   - **Mitigation**: Fix bugs incrementally, keep CI green
   - **Rollback**: Revert test threshold, fix tests in separate PRs

4. **PostgreSQL Migration**:
   - **Risk**: Data loss, connection issues
   - **Mitigation**: Test thoroughly in staging, backup before migration
   - **Rollback**: Keep SQLite fallback, document both paths

### Rollback Strategy

- **Database**: Keep SQLite option during transition, document both paths
- **Code**: All changes in feature branches, review before merge
- **CI/CD**: Keep existing workflows working, add new jobs incrementally
- **Monitoring**: Add metrics incrementally, don't break existing logging

---

## ✅ VERIFICATION COMMANDS

### Local Verification

```bash
# 1. Lint
npm run lint

# 2. Typecheck
npm run typecheck

# 3. Tests
npm test -- --coverage
# Coverage should be >= 85%

# 4. E2E Tests
npm run test:e2e

# 5. Build
npm run build

# 6. Prisma
npx prisma generate
npx prisma migrate deploy
npx prisma studio

# 7. Database Backup (when implemented)
./scripts/db/backup.sh

# 8. Security Scan
npm audit --audit-level=moderate
```

### CI Verification

- All GitHub Actions workflows pass
- Coverage report uploaded (>= 85%)
- E2E tests pass
- Build succeeds
- Security scan passes (no critical vulnerabilities)

---

## 📅 TIMELINE

- **Week 1-2**: Phase 1 (Database, Security, Tests)
- **Week 3-4**: Phase 2 (Observability, OpenAPI, CI/CD)
- **Week 5-6**: Phase 3 (Performance, RAG quality)

**Total**: 6 weeks for complete production-grade upgrade

---

## 📝 NOTES

- All changes must be incremental, atomic commits
- Keep public API/contracts stable
- No breaking changes without compatibility layer
- Update `.env.example` when adding env vars
- Update README with new features/changes

