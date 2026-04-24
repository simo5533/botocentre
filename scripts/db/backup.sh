#!/bin/bash
# Backup PostgreSQL database with rotation

set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-./backups}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/backup_$TIMESTAMP.sql"

# Validate DATABASE_URL is set
if [ -z "${DATABASE_URL:-}" ]; then
  echo "❌ Error: DATABASE_URL environment variable is not set"
  exit 1
fi

# Create backup directory if it doesn't exist
mkdir -p "$BACKUP_DIR"

echo "📦 Starting database backup..."

# Perform backup
pg_dump "$DATABASE_URL" > "$BACKUP_FILE"

if [ $? -eq 0 ]; then
  echo "✅ Backup created: $BACKUP_FILE"
  
  # Compress backup
  gzip "$BACKUP_FILE"
  echo "✅ Backup compressed: $BACKUP_FILE.gz"
  
  # Keep only last 30 days of backups
  find "$BACKUP_DIR" -name "backup_*.sql.gz" -mtime +30 -delete
  echo "✅ Old backups cleaned (kept last 30 days)"
  
  # Show backup size
  BACKUP_SIZE=$(du -h "$BACKUP_FILE.gz" | cut -f1)
  echo "📊 Backup size: $BACKUP_SIZE"
else
  echo "❌ Backup failed!"
  exit 1
fi

echo "✨ Backup completed successfully!"

