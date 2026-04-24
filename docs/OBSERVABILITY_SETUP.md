# Observability Setup Guide

## Quick Start

### 1. Install Dependencies

```bash
npm install prom-client
```

### 2. Start Monitoring Stack

```bash
# Start Prometheus and Grafana
docker-compose --profile monitoring up -d

# Access Prometheus
open http://localhost:9090

# Access Grafana
open http://localhost:3001
# Default credentials: admin / admin
```

### 3. Verify Metrics Endpoint

```bash
# Check if metrics endpoint is accessible
curl http://localhost:3000/api/metrics
```

### 4. Configure Grafana

1. Login to Grafana (http://localhost:3001)
2. Go to Configuration → Data Sources
3. Add Prometheus data source:
   - URL: `http://prometheus:9090`
   - Access: Server (default)
   - Click "Save & Test"

4. Import Dashboard:
   - Go to Dashboards → Import
   - Upload `ops/grafana/dashboards/student-portal.json`
   - Select Prometheus data source
   - Click "Import"

## Environment Variables

Add to `.env`:

```env
# Optional: Protect metrics endpoint with token
METRICS_TOKEN=your-secure-token-here

# Prometheus (optional)
PROMETHEUS_PORT=9090

# Grafana (optional)
GRAFANA_PORT=3001
GRAFANA_USER=admin
GRAFANA_PASSWORD=admin
```

## Testing Metrics

### Check Metrics Endpoint

```bash
curl http://localhost:3000/api/metrics
```

You should see Prometheus metrics in text format.

### View in Prometheus

1. Go to http://localhost:9090
2. Go to Status → Targets
3. Verify `student-portal-app` target is UP

### Query Metrics

In Prometheus UI, try these queries:

```
# HTTP request rate
rate(http_requests_total[5m])

# HTTP request duration (P95)
histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))

# Authentication success rate
rate(auth_success_total[5m])

# Memory usage
process_memory_usage_bytes{type="heapUsed"}
```

## Troubleshooting

### Metrics Endpoint Returns 403

**Solution**: Set `METRICS_TOKEN` environment variable or allow internal network access.

### Prometheus Can't Scrape Metrics

**Issue**: `host.docker.internal` may not work on all systems.

**Solution**: 
- Linux: Use `172.17.0.1` (Docker bridge IP) or host IP
- Update `ops/prometheus/prometheus.yml` target accordingly

### Grafana Can't Connect to Prometheus

**Solution**: 
- Verify Prometheus container name is `student-portal-prometheus`
- Use service name `prometheus` in Grafana data source URL

## Next Steps

1. Configure alerts (see `ops/prometheus/alerts.yml`)
2. Set up Alertmanager for notifications
3. Create custom dashboards for business metrics
4. Integrate with log aggregation service

