# Performance Budgets & Instrumentation

## Performance Budgets

### Page Load Targets

| Metric | Target | Warning | Critical |
|--------|--------|---------|----------|
| **First Contentful Paint (FCP)** | < 1.8s | 1.8s - 2.5s | > 2.5s |
| **Largest Contentful Paint (LCP)** | < 2.5s | 2.5s - 4.0s | > 4.0s |
| **Time to Interactive (TTI)** | < 3.8s | 3.8s - 7.3s | > 7.3s |
| **Total Blocking Time (TBT)** | < 200ms | 200ms - 600ms | > 600ms |
| **Cumulative Layout Shift (CLS)** | < 0.1 | 0.1 - 0.25 | > 0.25 |
| **First Input Delay (FID)** | < 100ms | 100ms - 300ms | > 300ms |

### Bundle Size Targets

| Bundle | Target | Warning | Critical |
|--------|--------|---------|----------|
| **Initial JS** | < 200KB | 200KB - 300KB | > 300KB |
| **Initial CSS** | < 50KB | 50KB - 100KB | > 100KB |
| **Total Bundle** | < 500KB | 500KB - 1MB | > 1MB |

### API Response Times

| Endpoint | Target | Warning | Critical |
|----------|--------|---------|----------|
| **Auth (login)** | < 500ms | 500ms - 1s | > 1s |
| **Chat (response)** | < 2s | 2s - 5s | > 5s |
| **Attestations (list)** | < 300ms | 300ms - 1s | > 1s |
| **Attestations (generate)** | < 5s | 5s - 10s | > 10s |
| **PDF (download)** | < 1s | 1s - 3s | > 3s |

## Instrumentation

### Web Vitals

Tracked automatically via:
- Next.js built-in Web Vitals
- Vercel Analytics (if enabled)
- Custom performance monitoring

### Custom Metrics

```typescript
// Track custom metrics
import { trackMetric } from '@/lib/performance'

trackMetric('api_chat_response_time', duration)
trackMetric('pdf_generation_time', duration)
trackMetric('db_query_time', duration)
```

### Performance Monitoring

- **Sentry**: Error tracking + performance
- **Vercel Analytics**: Web Vitals
- **Custom logging**: Structured logs with timing

## Optimization Strategies

### Code Splitting

- Dynamic imports for heavy components
- Route-based code splitting
- Component lazy loading

### Caching

- **Redis**: API responses, student data
- **Next.js**: Static generation, ISR
- **Browser**: Service workers (future)

### Database

- Indexes on frequently queried fields
- Connection pooling
- Query optimization

### Images

- Next.js Image optimization
- WebP format
- Lazy loading

## Monitoring

### Real User Monitoring (RUM)

- Web Vitals collection
- Error tracking
- Performance budgets alerts

### Synthetic Monitoring

- Lighthouse CI
- Playwright performance tests
- Scheduled checks

## Performance Budget Enforcement

### CI/CD

```yaml
# .github/workflows/performance.yml
- name: Lighthouse CI
  run: lhci autorun
```

### Alerts

- Sentry alerts for performance degradation
- GitHub Actions for budget violations
- Email notifications for critical issues

## Best Practices

1. **Measure First**: Always measure before optimizing
2. **Set Budgets**: Define clear performance budgets
3. **Monitor Continuously**: Track metrics in production
4. **Optimize Incrementally**: Small, measured improvements
5. **Test Regularly**: Performance tests in CI/CD

