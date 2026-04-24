# Observability Guide

## Overview

This application uses Prometheus for metrics collection and Grafana for visualization.

## Metrics

### Prometheus Metrics Endpoint

**Endpoint**: `GET /api/metrics`

**Security**: Protected by IP whitelist and/or auth token in production.

**Format**: Prometheus text format

### Available Metrics

#### HTTP Metrics
- `http_requests_total` - Total HTTP requests (labels: method, route, status)
- `http_request_duration_seconds` - HTTP request duration histogram (labels: method, route, status)

#### Authentication Metrics
- `auth_success_total` - Successful authentications (labels: type)
- `auth_failures_total` - Failed authentications (labels: type, reason)

#### Chat/RAG Metrics
- `chat_requests_total` - Chat requests (labels: mode)
- `rag_retrieval_total` - RAG retrievals (labels: status)
- `rag_retrieval_duration_seconds` - RAG retrieval duration histogram

#### Database Metrics
- `db_query_duration_seconds` - Database query duration histogram (labels: model, operation)

#### Process Metrics
- `process_memory_usage_bytes` - Memory usage (labels: type)
- `process_uptime_seconds` - Process uptime

### Using Metrics

Metrics are automatically recorded when using:
- Database queries (via Prisma middleware)
- HTTP requests (via metrics middleware - to be applied)

To record custom metrics:

```typescript
import { recordAuthSuccess, recordAuthFailure, recordChatRequest } from '@/lib/metrics/prometheus'

// Record authentication success
recordAuthSuccess('student')

// Record authentication failure
recordAuthFailure('student', 'invalid_credentials')

// Record chat request
recordChatRequest('openai')
```

## Prometheus Setup

### Using Docker Compose

```bash
# Start Prometheus (with monitoring profile)
docker-compose --profile monitoring up -d prometheus

# Access Prometheus UI
open http://localhost:9090
```

### Configuration

Prometheus configuration is in `ops/prometheus/prometheus.yml`.

**Scrape Target**: `http://host.docker.internal:3000/api/metrics`

**Scrape Interval**: 15 seconds

## Grafana Setup

### Using Docker Compose

```bash
# Start Grafana (with monitoring profile)
docker-compose --profile monitoring up -d grafana

# Access Grafana UI
open http://localhost:3001
# Default credentials: admin / admin
```

### Dashboards

Pre-configured dashboard is available at `ops/grafana/dashboards/student-portal.json`.

**To import**:
1. Go to Grafana UI
2. Dashboards → Import
3. Upload `ops/grafana/dashboards/student-portal.json`

**Or** (if provisioned):
- Dashboard is automatically available in Grafana

## Alerts

Alert rules are defined in `ops/prometheus/alerts.yml`.

### Alert Examples

1. **HighErrorRate**: >10% 5xx errors for 5 minutes
2. **HighLatencyP95**: P95 latency >2s for 10 minutes
3. **HighLatencyP99**: P99 latency >5s for 10 minutes
4. **AuthFailuresSpike**: >10 auth failures/sec for 5 minutes
5. **HighMemoryUsage**: Heap usage >90% for 5 minutes
6. **SlowDatabaseQueries**: P95 query duration >1s for 10 minutes
7. **RAGRetrievalFailures**: >10% failure rate for 5 minutes

### Alert Configuration

Edit `ops/prometheus/alerts.yml` to customize alerts.

To enable alerts in Prometheus, update `prometheus.yml`:

```yaml
rule_files:
  - "alerts.yml"

alerting:
  alertmanagers:
    - static_configs:
        - targets:
          # Add Alertmanager targets here
```

## Logging

### Structured Logging

All logs are in JSON format with:
- `timestamp`: ISO 8601 timestamp
- `level`: Log level (DEBUG, INFO, WARN, ERROR)
- `message`: Log message
- `requestId`: Request correlation ID
- `context`: Additional context (redacted for sensitive data)
- `environment`: Environment (development, production, test)

### Request ID Propagation

Request IDs are:
- Generated for each request
- Propagated in headers (`x-request-id`)
- Included in all logs
- Stored in audit logs

### Log Redaction

Sensitive data is automatically redacted from logs:
- Passwords
- API keys
- JWT tokens
- Authorization headers
- Database URLs (credentials redacted)

**Example**:

```typescript
logger.info('Login attempt', {
  email: 'user@example.com',
  password: 'secret123', // Will be redacted as "***REDACTED***"
})
```

## Monitoring Best Practices

1. **Set up alerts** for critical metrics (errors, latency, auth failures)
2. **Monitor dashboards** regularly for trends
3. **Use request IDs** to correlate logs across services
4. **Review logs** with redaction in mind (sensitive data is hidden)
5. **Set up log aggregation** in production (ELK, Loki, etc.)

## Production Recommendations

1. **Metrics Endpoint Security**:
   - Use `METRICS_TOKEN` environment variable
   - Restrict to internal network only
   - Use IP whitelist

2. **Log Aggregation**:
   - Send logs to centralized service (Datadog, New Relic, etc.)
   - Use structured format (JSON) for easy parsing
   - Set up log retention policies

3. **Alerting**:
   - Configure Alertmanager for notifications (Slack, PagerDuty, etc.)
   - Set appropriate alert thresholds
   - Use different severity levels

4. **Dashboards**:
   - Create custom dashboards for business metrics
   - Monitor key performance indicators
   - Set up anomaly detection

## Troubleshooting

### Metrics Not Appearing

1. Check if `/api/metrics` endpoint is accessible
2. Verify Prometheus scrape configuration
3. Check Prometheus targets: http://localhost:9090/targets

### High Memory Usage

Check `process_memory_usage_bytes` metric:
- `heapUsed`: Currently used heap memory
- `heapTotal`: Total allocated heap memory
- `rss`: Resident Set Size (total memory used)

### High Latency

Check `http_request_duration_seconds`:
- Identify slow routes
- Check database query duration (`db_query_duration_seconds`)
- Review RAG retrieval duration (`rag_retrieval_duration_seconds`)

### Authentication Issues

Check `auth_failures_total`:
- Review failure reasons
- Check for spikes (possible attack)
- Correlate with audit logs

## Resources

- [Prometheus Documentation](https://prometheus.io/docs/)
- [Grafana Documentation](https://grafana.com/docs/)
- [Prometheus Client for Node.js](https://github.com/siimon/prom-client)

