/**
 * Environment variables validation
 * Validates all required environment variables at startup
 */

import { z } from 'zod'

const envSchema = z.object({
  // Database
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  
  // OpenAI (optional - fallback available)
  OPENAI_API_KEY: z.string().optional(),
  
  // JWT Secret (required for production)
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters').optional(),
  
  // Node environment
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  
  // CORS & Security
  ALLOWED_ORIGIN: z.string().url().optional(),
  
  // Redis (optional - falls back to in-memory cache)
  REDIS_HOST: z.string().optional(),
  REDIS_PORT: z.string().optional(),
  REDIS_PASSWORD: z.string().optional(),
})

type Env = z.infer<typeof envSchema>

function getEnv(): Env {
  try {
    return envSchema.parse({
      DATABASE_URL: process.env.DATABASE_URL,
      OPENAI_API_KEY: process.env.OPENAI_API_KEY,
      JWT_SECRET: process.env.JWT_SECRET,
      NODE_ENV: process.env.NODE_ENV || 'development',
      ALLOWED_ORIGIN: process.env.ALLOWED_ORIGIN,
      REDIS_HOST: process.env.REDIS_HOST,
      REDIS_PORT: process.env.REDIS_PORT,
      REDIS_PASSWORD: process.env.REDIS_PASSWORD,
    })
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

// Warn if OPENAI_API_KEY is missing (but not required due to fallback)
if (!env.OPENAI_API_KEY) {
  console.warn('ℹ️  INFO: OPENAI_API_KEY not set. Chat will use local fallback assistant.')
}

