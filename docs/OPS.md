# Operations Guide
## Student Portal App - Production Operations

**Last Updated**: December 2024

---

## Database Operations

### Backup Strategy

#### Automated Backups

**Script**: `scripts/db/backup.sh`

```bash
#!/bin/bash
# Backup PostgreSQL database with rotation

BACKUP_DIR="./backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/backup_$TIMESTAMP.sql"

# Create backup directory if it doesn't exist
mkdir -p $BACKUP_DIR

# Perform backup
pg_dump $DATABASE_URL > $BACKUP_FILE

# Compress backup
gzip $BACKUP_FILE

# Keep only last 30 days of backups
find $BACKUP_DIR -name "backup_*.sql.gz" -mtime +30 -delete

echo "Backup completed: $BACKUP_FILE.gz"
```

**Cron Job** (Daily at 2 AM):
```cron
0 2 * * * /path/to/scripts/db/backup.sh
```

#### Manual Backup

```bash
# Full backup
pg_dump $DATABASE_URL > backup_$(date +%Y%m%d).sql

# Backup specific tables
pg_dump -t students -t admins $DATABASE_URL > users_backup.sql

# Compressed backup
pg_dump $DATABASE_URL | gzip > backup_$(date +%Y%m%d).sql.gz
```

### Restore Strategy

**Script**: `scripts/db/restore.sh`

```bash
#!/bin/bash
# Restore PostgreSQL database from backup

if [ -z "$1" ]; then
  echo "Usage: $0 <backup_file.sql>"
  exit 1
fi

BACKUP_FILE=$1

# Confirm restore
read -p "This will replace the current database. Continue? (y/N) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
  exit 1
fi

# Restore from backup
if [[ $BACKUP_FILE == *.gz ]]; then
  gunzip -c $BACKUP_FILE | psql $DATABASE_URL
else
  psql $DATABASE_URL < $BACKUP_FILE
fi

echo "Restore completed from: $BACKUP_FILE"
```

**Restore Procedure**:

1. **Stop the application** (to prevent writes during restore)
2. **Create backup of current state** (safety)
3. **Run restore script**: `./scripts/db/restore.sh backup_20241201.sql`
4. **Verify data**: Check critical tables
5. **Restart application**

### Backup Retention

- **Daily backups**: Kept for 30 days
- **Weekly backups**: Kept for 12 weeks (first backup of each week)
- **Monthly backups**: Kept for 12 months (first backup of each month)

### Database Migrations

**Development**:
```bash
# Create new migration
npx prisma migrate dev --name migration_name

# Apply migrations
npx prisma migrate deploy
```

**Production**:
```bash
# Generate Prisma Client
npx prisma generate

# Apply migrations (no new migration creation)
npx prisma migrate deploy
```

**Rollback Strategy**:
- Keep SQL backups before migrations
- Document rollback SQL scripts
- Test migrations in staging first

---

## Monitoring & Health Checks

### Health Check Endpoint

**Endpoint**: `GET /api/health`

**Response**:
```json
{
  "status": "ok",
  "timestamp": "2024-12-01T00:00:00.000Z",
  "services": {
    "database": "connected",
    "redis": "connected"
  }
}
```

### Database Health Check

```bash
# Check database connection
psql $DATABASE_URL -c "SELECT 1"

# Check database size
psql $DATABASE_URL -c "SELECT pg_size_pretty(pg_database_size(current_database()));"

# Check active connections
psql $DATABASE_URL -c "SELECT count(*) FROM pg_stat_activity WHERE state = 'active';"
```

### Redis Health Check

```bash
# Check Redis connection
redis-cli -h $REDIS_HOST -p $REDIS_PORT ping

# Check Redis info
redis-cli -h $REDIS_HOST -p $REDIS_PORT INFO
```

---

## Logging

### Log Locations

- **Application logs**: Structured JSON logs via `lib/logger.ts`
- **Error logs**: Sentry (error tracking)
- **Access logs**: Web server logs (Nginx/Apache)

### Log Levels

- `error`: Critical errors requiring immediate attention
- `warn`: Warnings that should be investigated
- `info`: Informational messages (default)
- `debug`: Detailed debugging information (dev only)

### Log Rotation

Configure log rotation to prevent disk space issues:

```bash
# Example logrotate config
/path/to/app/logs/*.log {
  daily
  rotate 30
  compress
  delaycompress
  notifempty
  create 0640 app app
}
```

---

## Deployment

### Pre-Deployment Checklist

- [ ] Database migrations tested in staging
- [ ] Environment variables updated
- [ ] Backup current production database
- [ ] Verify health checks pass
- [ ] Review recent commits/changes
- [ ] Notify team of deployment

### Deployment Steps

1. **Backup database**: `./scripts/db/backup.sh`
2. **Pull latest code**: `git pull origin main`
3. **Install dependencies**: `npm ci`
4. **Run migrations**: `npx prisma migrate deploy`
5. **Build application**: `npm run build`
6. **Restart application**: `pm2 restart app` or similar
7. **Verify health**: `curl http://localhost:3000/api/health`
8. **Monitor logs**: Watch for errors

### Rollback Procedure

1. **Stop application**
2. **Restore database** (if needed): `./scripts/db/restore.sh backup_XXX.sql`
3. **Revert code**: `git revert <commit-hash>` or `git reset --hard <previous-commit>`
4. **Rebuild and restart**
5. **Verify functionality**

---

## Security

### Secrets Management

- **Environment variables**: Store in `.env` (never commit)
- **Production secrets**: Use secret management service (AWS Secrets Manager, Vault, etc.)
- **Rotation**: Rotate secrets regularly (JWT_SECRET, DB passwords)

### Security Updates

- **Dependencies**: Run `npm audit` regularly
- **Patches**: Apply security patches promptly
- **Dependabot**: Enable for automatic dependency updates

### Access Control

- **Admin accounts**: Review and disable unused accounts
- **Audit logs**: Review regularly for suspicious activity
- **RBAC**: Ensure proper role assignments

---

## Performance

### Database Performance

**Slow Query Monitoring**:
- Queries > 100ms logged in development
- Queries > 500ms logged in production

**Optimization**:
- Add indexes for frequently queried fields
- Use `select` to limit fields returned
- Monitor connection pool usage

**Connection Pooling**:
```env
DATABASE_URL="postgresql://user:pass@host:5432/db?connection_limit=10&pool_timeout=20"
```

### Cache Management

**Redis Cache**:
- Cache invalidation on data updates
- TTL configuration for different data types
- Monitor cache hit rates

**Clear Cache**:
```bash
redis-cli -h $REDIS_HOST -p $REDIS_PORT FLUSHDB
```

---

## Troubleshooting

### Common Issues

#### Database Connection Errors

**Symptoms**: `ECONNREFUSED` or timeout errors

**Solutions**:
1. Check database service status
2. Verify DATABASE_URL is correct
3. Check firewall/network rules
4. Verify connection pool limits

#### High Memory Usage

**Symptoms**: Application crashes, slow performance

**Solutions**:
1. Check for memory leaks (heap snapshots)
2. Review query patterns (avoid loading too much data)
3. Increase memory limits if needed
4. Enable memory monitoring

#### Slow Queries

**Symptoms**: High latency, timeout errors

**Solutions**:
1. Check slow query logs
2. Add missing indexes
3. Optimize queries (avoid N+1)
4. Consider query caching

---

## Emergency Contacts

- **On-call Engineer**: [Contact]
- **Database Admin**: [Contact]
- **Security Team**: [Contact]

---

## Appendix

### Useful Commands

```bash
# Database size
psql $DATABASE_URL -c "SELECT pg_size_pretty(pg_database_size(current_database()));"

# Table sizes
psql $DATABASE_URL -c "SELECT schemaname, tablename, pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size FROM pg_tables WHERE schemaname = 'public' ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;"

# Active connections
psql $DATABASE_URL -c "SELECT count(*), state FROM pg_stat_activity GROUP BY state;"

# Long-running queries
psql $DATABASE_URL -c "SELECT pid, now() - pg_stat_activity.query_start AS duration, query FROM pg_stat_activity WHERE (now() - pg_stat_activity.query_start) > interval '5 minutes';"
```

