/**
 * Input sanitization utilities
 * Protects against XSS and HTML injection attacks
 */

/**
 * Sanitizes HTML content to prevent XSS attacks
 * Uses DOMPurify-like approach (simplified for server-side)
 */
export function sanitizeHtml(html: string): string {
  if (!html || typeof html !== 'string') {
    return ''
  }

  // Remove HTML tags and entities
  // First remove script tags and their content
  let sanitized = html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '') // Remove script tags
    .replace(/<[^>]*>/g, '') // Remove remaining HTML tags
    .replace(/&[#\w]+;/g, '') // Remove HTML entities
    .trim()

  return sanitized
}

/**
 * Sanitizes plain text input
 * Removes potentially dangerous characters and limits length
 */
export function sanitizeInput(input: string, maxLength: number = 2000): string {
  if (!input || typeof input !== 'string') {
    return ''
  }

  return input
    .trim()
    .replace(/[<>]/g, '') // Remove HTML brackets
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+\s*=/gi, '') // Remove event handlers (onclick, onerror, etc.)
    .slice(0, maxLength) // Limit length
}

/**
 * Sanitizes email input
 */
export function sanitizeEmail(email: string): string {
  if (!email || typeof email !== 'string') {
    return ''
  }

  // Remove any HTML/script tags and limit length
  return sanitizeInput(email, 255)
    .toLowerCase()
    .trim()
}

/**
 * Sanitizes URL input
 */
export function sanitizeUrl(url: string): string {
  if (!url || typeof url !== 'string') {
    return ''
  }

  // Remove javascript: and data: protocols
  const sanitized = url
    .trim()
    .replace(/^javascript:/gi, '')
    .replace(/^data:/gi, '')
    .replace(/^vbscript:/gi, '')

  // Validate URL format
  try {
    const parsed = new URL(sanitized)
    // Only allow http and https protocols
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return ''
    }
    return sanitized
  } catch {
    // Invalid URL format
    return ''
  }
}

/**
 * Sanitizes file name
 */
export function sanitizeFileName(fileName: string): string {
  if (!fileName || typeof fileName !== 'string') {
    return ''
  }

  // Remove path traversal attempts and dangerous characters
  return fileName
    .replace(/\.\./g, '') // Remove path traversal
    .replace(/[\/\\]/g, '_') // Replace slashes
    .replace(/[<>:"|?*]/g, '') // Remove dangerous characters
    .trim()
    .slice(0, 255) // Limit length
}

