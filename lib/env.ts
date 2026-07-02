/**
 * Environment variables validation
 * Validates all required environment variables at startup
 */

import { z } from 'zod'

const envSchema = z.object({
  // Database (REQUIRED)
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  
  // OpenAI (optional - fallback available)
  OPENAI_API_KEY: z.string().optional(),
  // Modèle OpenAI pour extraction bulletin PDF (défaut : gpt-4o-mini)
  OPENAI_BULLETIN_MODEL: z.string().optional(),

  // pdf.co – extraction OCR bulletins scannés (optionnel)
  PDF_CO_API_KEY: z.string().optional(),
  
  // JWT Secret (required for production, optional in development)
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters').optional(),
  
  // JWT Refresh Secret (optional - uses JWT_SECRET if not provided)
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters').optional(),
  
  // Node environment
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  
  // CORS & Security
  ALLOWED_ORIGIN: z.string().url().optional(),
  
  // Redis (optional - falls back to in-memory cache)
  REDIS_HOST: z.string().optional(),
  REDIS_PORT: z.string().optional(),
  REDIS_PASSWORD: z.string().optional(),
  
  // Sentry (optional - error tracking)
  SENTRY_DSN: z.string().url().optional(),
  SENTRY_AUTH_TOKEN: z.string().optional(),
  
  // Next.js Public URL (optional - for absolute URLs)
  NEXT_PUBLIC_APP_URL: z.string().url().optional(),
})

type Env = z.infer<typeof envSchema>

function getEnv(): Env {
  try {
    const parsed = envSchema.parse({
      DATABASE_URL: process.env.DATABASE_URL,
      OPENAI_API_KEY: process.env.OPENAI_API_KEY,
      OPENAI_BULLETIN_MODEL: process.env.OPENAI_BULLETIN_MODEL,
      PDF_CO_API_KEY: process.env.PDF_CO_API_KEY,
      JWT_SECRET: process.env.JWT_SECRET,
      JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
      NODE_ENV: process.env.NODE_ENV || 'development',
      ALLOWED_ORIGIN: process.env.ALLOWED_ORIGIN,
      REDIS_HOST: process.env.REDIS_HOST,
      REDIS_PORT: process.env.REDIS_PORT,
      REDIS_PASSWORD: process.env.REDIS_PASSWORD,
      SENTRY_DSN: process.env.SENTRY_DSN,
      SENTRY_AUTH_TOKEN: process.env.SENTRY_AUTH_TOKEN,
      NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    })
    
    // Use JWT_SECRET as fallback for JWT_REFRESH_SECRET if not provided
    if (!parsed.JWT_REFRESH_SECRET && parsed.JWT_SECRET) {
      parsed.JWT_REFRESH_SECRET = parsed.JWT_SECRET
    }
    
    return parsed
  } catch (error) {
    if (error instanceof z.ZodError) {
      const missing = error.errors.map((e) => `${e.path.join('.')}: ${e.message}`).join('\n')
      throw new Error(`❌ Environment variables validation failed:\n${missing}`)
    }
    throw error
  }
}

export const env = getEnv()

// Warn if JWT_SECRET is missing in production
if (env.NODE_ENV === 'production' && !env.JWT_SECRET) {
  console.warn('⚠️  WARNING: JWT_SECRET is not set in production. Authentication may be insecure.')
}

// Warn if JWT_REFRESH_SECRET is missing in production
if (env.NODE_ENV === 'production' && !env.JWT_REFRESH_SECRET) {
  console.warn('⚠️  WARNING: JWT_REFRESH_SECRET is not set in production. Using JWT_SECRET as fallback.')
}

// Warn if OPENAI_API_KEY is missing (but not required due to fallback)
if (!env.OPENAI_API_KEY) {
  console.warn('ℹ️  INFO: OPENAI_API_KEY not set. Chat will use local fallback assistant.')
}

if (!env.PDF_CO_API_KEY) {
  console.warn('ℹ️  INFO: PDF_CO_API_KEY not set. Extraction bulletin PDF → Excel désactivée.')
}

// Warn if DATABASE_URL looks insecure
if (env.DATABASE_URL && env.DATABASE_URL.includes('password') && env.NODE_ENV === 'production') {
  console.warn('⚠️  WARNING: DATABASE_URL contains password. Ensure it is properly secured.')
}

