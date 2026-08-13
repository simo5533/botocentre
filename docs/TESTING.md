# Testing Guide

## Overview

This project uses **Jest** for unit and integration tests, and **Playwright** for E2E tests.

## Test Structure

```
__tests__/
  ├── lib/              # Unit tests for lib modules
  ├── integration/      # Integration tests (API routes with DB)
  │   └── api/         # API route integration tests
  ├── e2e/             # End-to-end tests (Playwright)
  └── setup/           # Test setup and utilities
      └── test-db.ts   # Database setup for tests
```

## Running Tests

### Unit Tests
```bash
npm test                 # Run all tests
npm test -- --watch     # Watch mode
npm test -- --coverage  # With coverage report
```

### Integration Tests
```bash
npm test -- __tests__/integration
```

### E2E Tests
```bash
npm run test:e2e              # Run E2E tests
npm run test:e2e:headed       # Run in headed mode
npm run test:e2e:ui           # Run with UI
```

### Coverage
```bash
npm run test:coverage
```

Coverage reports are generated in `coverage/` directory.

## Coverage Thresholds

**Target: 85%+ coverage**

- **Global**: 85% (branches, functions, lines, statements)
- **lib/**: 90% (critical modules)
- **app/api/**: 85% (API routes)

Tests will fail if coverage falls below these thresholds.

## Test Database

Integration tests use an isolated test database:

- **Development**: PostgreSQL test database (via docker-compose)
- **CI**: PostgreSQL or SQLite (depending on setup)

### Setup Test Database

```bash
# Start test database
docker-compose -f docker-compose.test.yml up -d

# Run migrations
DATABASE_URL="postgresql://..." npx prisma migrate deploy
```

### Test Database Helpers

```typescript
import { resetDatabase, seedTestData, cleanupDatabase } from '__tests__/setup/test-db'

beforeEach(async () => {
  await resetDatabase()      // Clean all tables
  await seedTestData()       // Seed test data
})

afterAll(async () => {
  await cleanupDatabase()    // Cleanup and disconnect
})
```

## Writing Tests

### Unit Tests

Test individual functions/modules in isolation:

```typescript
// __tests__/lib/my-module.test.ts
import { myFunction } from '@/lib/my-module'

describe('myFunction', () => {
  it('should do something', () => {
    expect(myFunction('input')).toBe('expected')
  })
})
```

### Integration Tests

Test API routes with database:

```typescript
// __tests__/integration/api/users.test.ts
import { resetDatabase, seedTestData, testPrisma } from '../setup/test-db'

describe('POST /api/users', () => {
  beforeEach(async () => {
    await resetDatabase()
    await seedTestData()
  })

  it('should create a user', async () => {
    // Test implementation
  })
})
```

### E2E Tests

Test complete user flows:

```typescript
// __tests__/e2e/auth-flow.spec.ts
import { test, expect } from '@playwright/test'

test('user can login', async ({ page }) => {
  await page.goto('/login')
  await page.fill('input[type="email"]', 'user@test.com')
  await page.fill('input[type="password"]', 'password')
  await page.click('button[type="submit"]')
  await expect(page).toHaveURL('/dashboard')
})
```

## Test Data

### Seed Data

Test data is seeded via `__tests__/setup/test-db.ts`:

- **Test Admin**: `test-admin@test.com` / `testpassword`
- **Test Student**: `test-student@test.com` / `testpassword`

### E2E Test Data

E2E tests use data from `prisma/seed.ts`:

- **Student**: `adam@ecole.ma` / `adam1234`
- **Parent**: `parent.alami@ecole.ma` / `parent123`
- **Admin**: `admin@ecole.ma` / `admin123`

## Best Practices

1. **Isolation**: Each test should be independent
2. **Cleanup**: Always reset database state between tests
3. **Naming**: Use descriptive test names
4. **Arrange-Act-Assert**: Structure tests clearly
5. **Mocking**: Mock external dependencies (APIs, services)
6. **Coverage**: Aim for 85%+ coverage on critical paths

## CI/CD

Tests run automatically in CI:

1. **Lint & Type Check**
2. **Unit Tests** (with coverage check)
3. **E2E Tests**
4. **Build**

If coverage falls below thresholds, CI will fail.

## Troubleshooting

### Tests Fail in CI but Pass Locally

- Check database connection (CI uses different DATABASE_URL)
- Verify test data is seeded correctly
- Check for race conditions in parallel tests

### Coverage Below Threshold

```bash
# Generate coverage report
npm run test:coverage

# Check coverage/coverage-summary.json
# Add tests for uncovered code paths
```

### E2E Tests Timeout

- Increase timeout in `playwright.config.ts`
- Check if dev server is running
- Verify test selectors are correct

## Resources

- [Jest Documentation](https://jestjs.io/)
- [Playwright Documentation](https://playwright.dev/)
- [Testing Library](https://testing-library.com/)

