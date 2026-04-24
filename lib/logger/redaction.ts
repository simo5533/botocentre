/**
 * Log Redaction Utilities
 * 
 * Removes sensitive data from logs (passwords, tokens, secrets)
 */

/**
 * Patterns to redact from logs
 */
const REDACTION_PATTERNS = [
  // Passwords
  /("password"\s*:\s*")([^"]+)(")/gi,
  /("password"\s*:\s*')([^']+)(')/gi,
  /(password=)([^\s&]+)/gi,
  
  // API Keys
  /("api[_-]?key"\s*:\s*")([^"]+)(")/gi,
  /("api[_-]?key"\s*:\s*')([^']+)(')/gi,
  /(api[_-]?key=)([^\s&]+)/gi,
  /(sk-[a-zA-Z0-9]+)/g, // OpenAI API keys
  
  // JWT Tokens
  /("token"\s*:\s*")([^"]+)(")/gi,
  /("token"\s*:\s*')([^']+)(')/gi,
  /(token=)([^\s&]+)/gi,
  /(Bearer\s+)([a-zA-Z0-9._-]+)/gi,
  
  // Secrets
  /("secret"\s*:\s*")([^"]+)(")/gi,
  /("secret"\s*:\s*')([^']+)(')/gi,
  /(secret=)([^\s&]+)/gi,
  
  // Authorization headers
  /("authorization"\s*:\s*")([^"]+)(")/gi,
  /("authorization"\s*:\s*')([^']+)(')/gi,
  /(authorization:\s*)([^\r\n]+)/gi,
  
  // Database URLs (keep structure, redact credentials)
  /(postgresql:\/\/)([^:]+):([^@]+)@/gi,
  /(mysql:\/\/)([^:]+):([^@]+)@/gi,
  /(mongodb:\/\/)([^:]+):([^@]+)@/gi,
  
  // Redis URLs
  /(redis:\/\/:)([^@]+)@/gi,
]

/**
 * Redact sensitive data from a string
 */
export function redactSensitiveData(text: string): string {
  let redacted = text

  for (const pattern of REDACTION_PATTERNS) {
    redacted = redacted.replace(pattern, (match, ...groups) => {
      // For patterns with groups, keep the prefix and replace the sensitive part
      if (groups.length >= 2) {
        return `${groups[0]}***REDACTED***${groups[groups.length - 1] || ''}`
      }
      // For simple patterns, just replace
      return '***REDACTED***'
    })
  }

  return redacted
}

/**
 * Redact sensitive fields from an object
 */
export function redactObject(obj: Record<string, any>): Record<string, any> {
  const sensitiveKeys = [
    'password',
    'token',
    'secret',
    'apiKey',
    'api_key',
    'authorization',
    'auth',
    'credentials',
    'jwt',
    'jwtSecret',
    'databaseUrl',
    'database_url',
    'dbUrl',
    'db_url',
    'redisUrl',
    'redis_url',
  ]

  const redacted = { ...obj }

  for (const key of Object.keys(redacted)) {
    const lowerKey = key.toLowerCase()

    // Check if key matches sensitive patterns
    if (sensitiveKeys.some((sk) => lowerKey.includes(sk.toLowerCase()))) {
      redacted[key] = '***REDACTED***'
      continue
    }

    // Recursively redact nested objects
    if (typeof redacted[key] === 'object' && redacted[key] !== null && !Array.isArray(redacted[key])) {
      redacted[key] = redactObject(redacted[key])
    }

    // Redact strings that might contain sensitive data
    if (typeof redacted[key] === 'string' && redacted[key].length > 0) {
      const redactedString = redactSensitiveData(redacted[key])
      if (redactedString !== redacted[key]) {
        redacted[key] = redactedString
      }
    }
  }

  return redacted
}

/**
 * Check if a value should be redacted
 */
export function shouldRedact(key: string, value: any): boolean {
  const lowerKey = key.toLowerCase()
  const sensitiveKeys = ['password', 'token', 'secret', 'apikey', 'authorization', 'jwt']

  return sensitiveKeys.some((sk) => lowerKey.includes(sk)) || 
         (typeof value === 'string' && (value.startsWith('Bearer ') || value.startsWith('sk-')))
}

