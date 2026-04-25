# 🔐 Template de Variables d'Environnement

Copiez ce contenu dans un fichier `.env.local` à la racine du projet.

```env
# ============================================================================
# DATABASE (REQUIRED)
# ============================================================================
# SQLite (Development)
DATABASE_URL="file:./dev.db"

# PostgreSQL (Production)
# DATABASE_URL="postgresql://user:password@localhost:5432/student_portal?schema=public"

# ============================================================================
# JWT SECURITY (REQUIRED IN PRODUCTION)
# ============================================================================
# Generate a secure random string (min 32 characters)
# Use: openssl rand -base64 32
JWT_SECRET="your-secret-key-minimum-32-characters-long-for-security"

# ============================================================================
# OPENAI API (OPTIONAL - Fallback available)
# ============================================================================
# Get your API key from: https://platform.openai.com/api-keys
OPENAI_API_KEY="sk-..."

# ============================================================================
# NODE ENVIRONMENT
# ============================================================================
NODE_ENV="development"
# Options: development | production | test

# ============================================================================
# CORS & SECURITY (OPTIONAL)
# ============================================================================
# Allowed origin for CORS (leave empty for all origins in dev)
ALLOWED_ORIGIN="http://localhost:3000"

# ============================================================================
# REDIS CACHE (OPTIONAL - Falls back to in-memory cache)
# ============================================================================
REDIS_HOST="localhost"
REDIS_PORT="6379"
REDIS_PASSWORD=""

# ============================================================================
# JWT REFRESH SECRET (OPTIONAL - Uses JWT_SECRET if not provided)
# ============================================================================
JWT_REFRESH_SECRET="your-refresh-secret-key-minimum-32-characters-long"

# ============================================================================
# SENTRY (OPTIONAL - Error tracking)
# ============================================================================
SENTRY_DSN="https://..."
SENTRY_AUTH_TOKEN="..."

# ============================================================================
# NEXT.JS PUBLIC URL (OPTIONAL - For absolute URLs)
# ============================================================================
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

## Instructions

1. Créez un fichier `.env.local` à la racine du projet
2. Copiez le contenu ci-dessus
3. Remplissez les valeurs selon votre environnement
4. **NE COMMITTEZ JAMAIS** `.env.local` dans Git

