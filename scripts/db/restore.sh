#!/bin/bash
# Restore PostgreSQL database from backup

set -euo pipefail

if [ -z "${1:-}" ]; then
  echo "Usage: $0 <backup_file.sql[.gz]>"
  exit 1
fi

BACKUP_FILE="$1"

# Validate DATABASE_URL is set
if [ -z "${DATABASE_URL:-}" ]; then
  echo "❌ Error: DATABASE_URL environment variable is not set"
  exit 1
fi

# Check if backup file exists
if [ ! -f "$BACKUP_FILE" ]; then
  echo "❌ Error: Backup file not found: $BACKUP_FILE"
  exit 1
fi

echo "⚠️  WARNING: This will replace the current database!"
echo "📄 Backup file: $BACKUP_FILE"
read -p "Continue? (y/N) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
  echo "❌ Restore cancelled"
  exit 1
fi

echo "🔄 Starting database restore..."

# Restore from backup
if [[ $BACKUP_FILE == *.gz ]]; then
  echo "📦 Decompressing backup..."
  gunzip -c "$BACKUP_FILE" | psql "$DATABASE_URL"
else
  psql "$DATABASE_URL" < "$BACKUP_FILE"
fi

if [ $? -eq 0 ]; then
  echo "✅ Restore completed successfully from: $BACKUP_FILE"
else
  echo "❌ Restore failed!"
  exit 1
fi

