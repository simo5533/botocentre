# Setup Guide - Student Portal App

## Quick Start (Development)

### 1. Prerequisites

- Node.js 18+ and npm 9+
- Docker and Docker Compose (for PostgreSQL/Redis)
- Git

### 2. Clone and Install

```bash
# Clone repository
git clone <repo-url>
cd student-portal-app

# Install dependencies
npm install
```

### 3. Environment Setup

Create `.env` file (copy from `.env.example` if available):

```env
# Database - PostgreSQL (recommended)
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/student_portal?connection_limit=10&pool_timeout=20"

# JWT Secret (minimum 32 characters)
JWT_SECRET="your-super-secret-jwt-key-minimum-32-characters-long"

# Node Environment
NODE_ENV="development"

# OpenAI (optional - fallback available)
OPENAI_API_KEY="sk-..."

# Redis (optional)
REDIS_HOST="localhost"
REDIS_PORT="6379"
```

### 4. Start Database Services

```bash
# Start PostgreSQL and Redis via Docker Compose
docker-compose up -d

# Verify services are running
docker-compose ps

# Check PostgreSQL logs
docker-compose logs postgres
```

### 5. Database Migration

```bash
# Create initial migration
npx prisma migrate dev --name init

# Generate Prisma Client
npx prisma generate

# Seed database with demo data
npm run prisma:seed
```

### 6. Start Development Server

```bash
npm run dev
```

Application will be available at `http://localhost:3000`

### 7. Demo Credentials

After seeding:

- **Student**: `basma@ecole.ma` / `password123`
- **Admin**: `admin@ecole.ma` / `admin123`

---

## Production Setup

### Database

Use managed PostgreSQL service (AWS RDS, Google Cloud SQL, etc.) or self-hosted PostgreSQL.

**Connection String Format**:
```
postgresql://user:password@host:5432/database?connection_limit=10&pool_timeout=20&sslmode=require
```

### Environment Variables

All variables from `.env.example` are required in production, especially:
- `DATABASE_URL` (PostgreSQL)
- `JWT_SECRET` (minimum 32 characters)
- `NODE_ENV=production`

### Build and Deploy

```bash
# Build
npm run build

# Start production server
npm start
```

---

## Database Operations

### Backup

```bash
# Manual backup
./scripts/db/backup.sh

# Or with custom DATABASE_URL
DATABASE_URL="postgresql://..." ./scripts/db/backup.sh
```

### Restore

```bash
# Restore from backup
./scripts/db/restore.sh backups/backup_20241201_120000.sql.gz
```

### Prisma Studio (Database GUI)

```bash
npm run prisma:studio
```

Access at `http://localhost:5555`

---

## Troubleshooting

### Database Connection Issues

1. **Check PostgreSQL is running**:
   ```bash
   docker-compose ps
   ```

2. **Verify DATABASE_URL**:
   ```bash
   echo $DATABASE_URL
   ```

3. **Test connection**:
   ```bash
   docker exec -it student-portal-postgres psql -U postgres -d student_portal -c "SELECT 1;"
   ```

### Migration Issues

If migrations fail:

1. **Reset database** (⚠️ deletes all data):
   ```bash
   npx prisma migrate reset
   ```

2. **Check migration status**:
   ```bash
   npx prisma migrate status
   ```

### Prisma Client Issues

If you see "Prisma model not available" errors:

```bash
# Regenerate Prisma Client
npx prisma generate
```

---

## Development Scripts

```bash
# Development
npm run dev              # Start dev server
npm run build            # Build for production
npm run start            # Start production server

# Code Quality
npm run lint             # Run ESLint
npm run lint:fix         # Fix ESLint errors
npm run format           # Format with Prettier
npm run typecheck        # TypeScript type checking

# Testing
npm test                 # Run unit tests
npm run test:coverage    # Run tests with coverage
npm run test:e2e         # Run E2E tests (Playwright)

# Database
npm run prisma:generate  # Generate Prisma Client
npm run prisma:migrate   # Create new migration
npm run prisma:studio    # Open Prisma Studio
npm run prisma:seed      # Seed database

# Utilities
npm run db:check         # Check database connection
```

---

## Next Steps

- Read `docs/ARCHITECTURE.md` for system architecture
- Read `docs/OPS.md` for operations guide
- Read `docs/UPGRADE_PLAN.md` for production upgrade plan
