/**
 * API Error Taxonomy
 * 
 * Standardized error handling with consistent response format
 */

export enum ApiErrorCode {
  // Validation errors (400)
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  INVALID_INPUT = 'INVALID_INPUT',
  
  // Authentication errors (401)
  AUTHENTICATION_REQUIRED = 'AUTHENTICATION_REQUIRED',
  AUTHENTICATION_FAILED = 'AUTHENTICATION_FAILED',
  INVALID_TOKEN = 'INVALID_TOKEN',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  
  // Authorization errors (403)
  AUTHORIZATION_FAILED = 'AUTHORIZATION_FAILED',
  INSUFFICIENT_PERMISSIONS = 'INSUFFICIENT_PERMISSIONS',
  FORBIDDEN = 'FORBIDDEN',
  
  // Not found errors (404)
  NOT_FOUND = 'NOT_FOUND',
  RESOURCE_NOT_FOUND = 'RESOURCE_NOT_FOUND',
  
  // Conflict errors (409)
  CONFLICT = 'CONFLICT',
  RESOURCE_EXISTS = 'RESOURCE_EXISTS',
  DUPLICATE_ENTRY = 'DUPLICATE_ENTRY',
  
  // Rate limiting (429)
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  TOO_MANY_REQUESTS = 'TOO_MANY_REQUESTS',
  
  // Server errors (500)
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  DATABASE_ERROR = 'DATABASE_ERROR',
  EXTERNAL_SERVICE_ERROR = 'EXTERNAL_SERVICE_ERROR',
  
  // Service unavailable (503)
  SERVICE_UNAVAILABLE = 'SERVICE_UNAVAILABLE',
  DATABASE_UNAVAILABLE = 'DATABASE_UNAVAILABLE',
}

export interface ApiErrorDetails {
  code: ApiErrorCode
  message: string
  httpStatus: number
  requestId?: string
  fields?: Record<string, string[]>
  metadata?: Record<string, any>
}

/**
 * Standard API Error class
 */
export class ApiError extends Error {
  public readonly code: ApiErrorCode
  public readonly httpStatus: number
  public readonly requestId?: string
  public readonly fields?: Record<string, string[]>
  public readonly metadata?: Record<string, any>

  constructor(details: ApiErrorDetails) {
    super(details.message)
    this.name = 'ApiError'
    this.code = details.code
    this.httpStatus = details.httpStatus
    this.requestId = details.requestId
    this.fields = details.fields
    this.metadata = details.metadata

    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, ApiError)
    }
  }

  /**
   * Convert to JSON for API response
   */
  toJSON(): {
    success: false
    error: string
    code: string
    requestId?: string
    fields?: Record<string, string[]>
    timestamp: string
  } {
    return {
      success: false,
      error: this.message,
      code: this.code,
      ...(this.requestId && { requestId: this.requestId }),
      ...(this.fields && { fields: this.fields }),
      timestamp: new Date().toISOString(),
    }
  }
}

/**
 * Create validation error
 */
export function createValidationError(
  message: string,
  fields?: Record<string, string[]>,
  requestId?: string
): ApiError {
  return new ApiError({
    code: ApiErrorCode.VALIDATION_ERROR,
    message,
    httpStatus: 400,
    fields,
    requestId,
  })
}

/**
 * Create authentication error
 */
export function createAuthenticationError(
  message = 'Authentication required',
  requestId?: string
): ApiError {
  return new ApiError({
    code: ApiErrorCode.AUTHENTICATION_REQUIRED,
    message,
    httpStatus: 401,
    requestId,
  })
}

/**
 * Create authorization error
 */
export function createAuthorizationError(
  message = 'Insufficient permissions',
  requestId?: string
): ApiError {
  return new ApiError({
    code: ApiErrorCode.AUTHORIZATION_FAILED,
    message,
    httpStatus: 403,
    requestId,
  })
}

/**
 * Create not found error
 */
export function createNotFoundError(
  resource = 'Resource',
  requestId?: string
): ApiError {
  return new ApiError({
    code: ApiErrorCode.NOT_FOUND,
    message: `${resource} not found`,
    httpStatus: 404,
    requestId,
  })
}

/**
 * Create rate limit error
 */
export function createRateLimitError(
  message = 'Too many requests',
  requestId?: string
): ApiError {
  return new ApiError({
    code: ApiErrorCode.RATE_LIMIT_EXCEEDED,
    message,
    httpStatus: 429,
    requestId,
  })
}

/**
 * Create internal server error
 */
export function createInternalError(
  message = 'Internal server error',
  requestId?: string,
  metadata?: Record<string, any>
): ApiError {
  return new ApiError({
    code: ApiErrorCode.INTERNAL_ERROR,
    message,
    httpStatus: 500,
    requestId,
    metadata,
  })
}

/**
 * Create service unavailable error
 */
export function createServiceUnavailableError(
  message = 'Service temporarily unavailable',
  requestId?: string
): ApiError {
  return new ApiError({
    code: ApiErrorCode.SERVICE_UNAVAILABLE,
    message,
    httpStatus: 503,
    requestId,
  })
}

