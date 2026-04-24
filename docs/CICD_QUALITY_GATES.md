# CI/CD Quality Gates

## Overview

This document describes the quality gates enforced in our CI/CD pipelines to ensure code quality, security, and reliability.

## CI Pipeline Quality Gates

The CI pipeline runs on every push and pull request to `main` and `develop` branches.

### Required Checks (Blocking)

These checks must pass for code to be merged:

1. **Lint & Type Check** (`lint-and-typecheck`)
   - ESLint validation
   - Code formatting (Prettier)
   - TypeScript type checking
   - **Status**: Must pass

2. **Unit Tests** (`test`)
   - Jest unit and integration tests
   - Coverage thresholds enforced:
     - Global: 85% (branches, functions, lines, statements)
     - `lib/`: 90%
     - `app/api/`: 85%
   - **Status**: Must pass

3. **Build** (`build`)
   - Next.js production build
   - Prisma schema generation
   - **Status**: Must pass
   - **Dependencies**: Requires `lint-and-typecheck` and `test` to pass first

4. **Quality Gates Check** (`quality-gates`)
   - Validates that all critical jobs succeeded
   - Final gate before merge approval
   - **Status**: Must pass
   - **Dependencies**: Requires `lint-and-typecheck`, `test`, `build`, `security-audit`

### Non-Blocking Checks

These checks run but do not block merges (warnings only):

1. **E2E Tests** (`test-e2e`)
   - Playwright end-to-end tests
   - Test results uploaded as artifacts
   - **Status**: Recommended to pass, but non-blocking

2. **Security Audit** (`security-audit`)
   - npm audit for known vulnerabilities
   - Fails only on critical vulnerabilities
   - Moderate/high vulnerabilities generate warnings
   - **Status**: Non-blocking for moderate/high, blocking for critical

3. **CodeQL Analysis** (`codeql-analysis`)
   - Static code analysis for security issues
   - Results visible in GitHub Security tab
   - **Status**: Non-blocking (informational)

## CD Pipeline Quality Gates

The CD pipeline runs on pushes to `main` and version tags.

### Pre-Deployment Checks

1. **Quality Check** (`quality-check`)
   - Runs all critical checks before deployment
   - ESLint, type check, tests, build
   - **Status**: Must pass before any deployment

### Deployment Environments

- **Staging**: Deploys on push to `main`
- **Production**: Deploys on version tags (`v*`) or manual trigger

Both deployments require `quality-check` to pass.

## Coverage Thresholds

Coverage thresholds are enforced in `jest.config.js`:

```javascript
coverageThreshold: {
  global: {
    branches: 85,
    functions: 85,
    lines: 85,
    statements: 85,
  },
  './lib/': {
    branches: 90,
    functions: 90,
    lines: 90,
    statements: 90,
  },
  './app/api/': {
    branches: 85,
    functions: 85,
    lines: 85,
    statements: 85,
  },
}
```

If coverage falls below these thresholds, the test job will fail.

## Caching Strategy

To improve CI performance:

1. **Node Modules**: Cached via `cache: 'npm'` in Node.js setup
2. **Playwright Browsers**: Cached separately with version-based key
3. **Build Artifacts**: Uploaded for deployment use

## Required Status Checks

To enforce quality gates on pull requests, configure branch protection rules in GitHub:

1. Go to Repository Settings → Branches → Branch protection rules
2. Add rule for `main` and `develop` branches
3. Enable "Require status checks to pass before merging"
4. Select these required checks:
   - `lint-and-typecheck`
   - `test`
   - `build`
   - `quality-gates`

## Best Practices

1. **Run checks locally before pushing**:
   ```bash
   npm run lint
   npm run typecheck
   npm test
   npm run build
   ```

2. **Fix linting/formatting issues**:
   ```bash
   npm run lint:fix
   npm run format
   ```

3. **Ensure test coverage**:
   ```bash
   npm test -- --coverage
   ```

4. **Check for security issues**:
   ```bash
   npm audit
   ```

## Troubleshooting

### CI Fails on Coverage

If coverage is below threshold:
1. Check coverage report: `npm test -- --coverage`
2. Add tests for uncovered code paths
3. Review `jest.config.js` thresholds if adjustment needed

### CI Fails on Type Check

If TypeScript errors:
1. Run `npm run typecheck` locally
2. Fix type errors
3. Ensure all dependencies are installed

### CI Fails on Build

If build fails:
1. Run `npm run build` locally
2. Check for missing environment variables
3. Verify Prisma schema is up to date

### Security Audit Warnings

If security audit finds issues:
1. Review vulnerabilities: `npm audit`
2. Update dependencies: `npm audit fix`
3. Check for breaking changes before updating
4. Critical vulnerabilities will block CI

## Monitoring

- **CI Status**: Visible on GitHub PRs and Actions tab
- **Coverage**: Tracked via codecov (if configured)
- **Security**: CodeQL results in Security tab
- **Build Artifacts**: Available in Actions artifacts

## Future Improvements

Potential enhancements:
- [ ] Parallel test execution for faster CI
- [ ] Docker build job for containerized deployments
- [ ] Performance regression tests
- [ ] Automated dependency updates (Renovate/Dependabot)
- [ ] Visual regression testing
- [ ] Load testing before production deployment

