// Real authentication with password hashing verification
// Uses JWT tokens with HTTP-only cookies for secure session management

import { type NextRequest } from "next/server"
import bcrypt from "bcryptjs"
import { prisma } from "@/lib/db"
import type { Student } from "@/lib/types"
import { loginSchema } from "@/lib/validations"
import { generateToken, setAuthCookie, setRefreshTokenCookie } from "@/lib/auth"
import { AuthenticationError, ValidationError } from "@/lib/errors"
import { successResponse, errorResponse } from "@/lib/api-response"
import { sanitizeEmail } from "@/lib/sanitize"
import { logAuthEvent, logSecurityEvent } from "@/lib/audit"
import { getRequestMetadata } from "@/lib/api/request-helpers"
import { recordAuthFailure, recordAuthSuccess } from "@/lib/metrics/prometheus"
import { logger } from "@/lib/logger"
import { rateLimitMiddleware, createRateLimitHeaders, recordFailedRequest } from "@/lib/rate-limit-unified"
import { env } from "@/lib/env"
import { stripAnsiFromError } from "@/lib/strip-ansi"

export async function POST(req: NextRequest) {
  try {
    // Rate limiting for login endpoint (strict: 5 attempts per 15 minutes)
    const rateLimitResult = await rateLimitMiddleware(req, undefined, {
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 5, // 5 attempts
    })
    
    if (!rateLimitResult.allowed) {
      const headers = createRateLimitHeaders(rateLimitResult)
      return errorResponse(
        'Trop de tentatives de connexion. Veuillez réessayer dans 15 minutes.',
        429,
        'RATE_LIMIT_EXCEEDED',
        undefined,
        headers
      )
    }

    const body = await req.json()

    // Validate input with Zod
    const validationResult = loginSchema.safeParse(body)
    if (!validationResult.success) {
      const fields: Record<string, string[]> = {}
      validationResult.error.errors.forEach((err: { path: (string | number)[]; message: string }) => {
        const path = err.path.join('.')
        if (!fields[path]) fields[path] = []
        fields[path].push(err.message)
      })
      return errorResponse(
        'Validation échouée',
        400,
        'VALIDATION_ERROR',
        fields
      )
    }

    const { email: rawEmail, password } = validationResult.data

    // Sanitize email input
    const email = sanitizeEmail(rawEmail)

    // IP address and user agent are retrieved via getRequestMetadata() later

    // Find student by email
    // IMMEDIATE FIX: Select only fields required for authentication to avoid conversion errors
    // Excluding createdAt/updatedAt which may have invalid date values
    const student = await prisma.student.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        password: true,
        firstName: true,
        lastName: true,
        filiere: true,
        annee: true,
        // Excluding createdAt/updatedAt - may have invalid date values causing conversion errors
        twoFactorEnabled: true,
        twoFactorSecret: true,
        twoFactorBackupCodes: true,
      },
    })

    if (!student) {
      // Record failed request for bot detection
      const identifier = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown'
      recordFailedRequest(`ip:${identifier}`)
      
      // Get request metadata
      const metadata = getRequestMetadata(req)
      
      // Record metrics
      recordAuthFailure('student', 'user_not_found')
      
      // Log failed login attempt
      await logSecurityEvent(
        'STUDENT',
        0, // Unknown user
        'LOGIN_FAILED',
        { email, reason: 'USER_NOT_FOUND' },
        metadata.ipAddress || undefined,
        metadata.userAgent || undefined,
        metadata.requestId
      )
      // Use generic error to prevent email enumeration
      throw new AuthenticationError('Identifiants invalides')
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, student.password)

    if (!isValidPassword) {
      // Record failed request for bot detection
      const identifier = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown'
      recordFailedRequest(`ip:${identifier}`)
      
      // Get request metadata
      const metadata = getRequestMetadata(req)
      
      // Record metrics
      recordAuthFailure('student', 'invalid_password')
      
      // Log failed login attempt
      await logAuthEvent('STUDENT', student.id, 'LOGIN_FAILED', metadata.ipAddress || undefined, metadata.userAgent || undefined, metadata.requestId)
      throw new AuthenticationError('Identifiants invalides')
    }

    // Generate access token (short-lived)
    const accessToken = generateToken(student.id, student.email, 'access', '7d')
    
    // Generate refresh token (long-lived)
    const refreshToken = generateToken(student.id, student.email, 'refresh', '30d')

    // Return student without password
    // Add createdAt/updatedAt with current timestamp since we excluded them from select
    const { password: _, ...studentWithoutPassword } = student
    const studentResponse: Student = {
      ...studentWithoutPassword,
      createdAt: new Date(), // Use current date since we excluded it from select to avoid conversion errors
      updatedAt: new Date(),
    } as Student

    // Create response first
    const response = successResponse({
      student: studentResponse,
      // Token is set in HTTP-only cookie, not returned in response
    })

    // Set HTTP-only cookies on the response
    // Note: In Next.js 16, we need to set cookies on the response object
    try {
      await setAuthCookie(accessToken)
      await setRefreshTokenCookie(refreshToken)
    } catch (cookieError) {
      logger.error("[auth/login] Error setting cookies", {
        error: cookieError instanceof Error ? cookieError.message : String(cookieError),
      })
      // Continue anyway - tokens are generated, cookies might still work
      // If cookies fail, user will need to login again but it's not critical
    }

    // Get request metadata
    const metadata = getRequestMetadata(req)
    
    // Record metrics
    recordAuthSuccess('student')
    
    // Log successful login (non-blocking)
    logAuthEvent('STUDENT', student.id, 'LOGIN', metadata.ipAddress || undefined, metadata.userAgent || undefined, metadata.requestId).catch((logError) => {
      logger.error("[auth/login] Error logging auth event", {
        error: logError instanceof Error ? logError.message : String(logError),
      })
    })

    return response
  } catch (error) {
    if (error instanceof AuthenticationError) {
      return errorResponse(error.message, error.statusCode, error.code)
    }
    if (error instanceof ValidationError) {
      return errorResponse(error.message, error.statusCode, error.code, error.fields)
    }
    
    // Log detailed error for debugging (server-side only)
    const errorDetails = error instanceof Error 
      ? { 
          message: error.message, 
          stack: error.stack?.substring(0, 500), 
          name: error.name,
          // Check if it's a Prisma error
          isPrismaError: error.constructor.name === 'PrismaClientKnownRequestError' || 
                        error.constructor.name === 'PrismaClientValidationError',
        }
      : { error: String(error) }
    
    logger.error("[auth/login] ERROR", errorDetails)
    
    // Strip ANSI codes and prepare clean error message
    let cleanErrorMessage = "Erreur serveur. Veuillez réessayer plus tard."
    
    if (error instanceof Error) {
      const rawMessage = error.message
      const cleanMessage = stripAnsiFromError(rawMessage)
      
      // Check for Prisma conversion errors
      if (cleanMessage.includes('Conversion failed') || cleanMessage.includes('invalid characters')) {
        logger.error("[auth/login] Prisma conversion error detected", {
          originalMessage: cleanMessage,
        })
        cleanErrorMessage = "Erreur de données. Veuillez contacter l'administrateur."
      } else if (env.NODE_ENV === 'development') {
        // In development, show more details (but still clean)
        cleanErrorMessage = `Erreur serveur: ${cleanMessage}`
      }
    }
    
    return errorResponse(cleanErrorMessage, 500, 'INTERNAL_ERROR')
  }
}
