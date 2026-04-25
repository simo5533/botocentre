/**
 * Errors - Centralized exports
 * Error handling utilities and error classes
 */

// New API error system (preferred)
export * from "./api-error"

// Legacy error classes (for backward compatibility)
export {
  AppError,
  ValidationError,
  NotFoundError,
  AuthenticationError,
  AuthorizationError,
  RateLimitError,
} from "../errors"

