/**
 * Configuration de Sécurité Avancée
 * 
 * Paramètres de sécurité expert-level
 */

/**
 * Headers de sécurité
 */
export const securityHeaders = {
  'X-DNS-Prefetch-Control': 'on',
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self' 'unsafe-eval' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "font-src 'self' data:",
    "connect-src 'self' https://api.openai.com",
    "frame-ancestors 'none'",
  ].join('; '),
} as const

/**
 * Configuration de rate limiting
 */
export const rateLimitConfig = {
  // Limites par endpoint
  endpoints: {
    '/api/auth/login': {
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 5, // 5 tentatives
      message: 'Trop de tentatives de connexion. Veuillez réessayer dans 15 minutes.',
    },
    '/api/chat': {
      windowMs: 60 * 1000, // 1 minute
      max: 10, // 10 requêtes
      message: 'Trop de requêtes. Veuillez patienter.',
    },
    '/api/attestations': {
      windowMs: 60 * 1000, // 1 minute
      max: 5, // 5 requêtes
      message: 'Trop de requêtes. Veuillez patienter.',
    },
    default: {
      windowMs: 60 * 1000, // 1 minute
      max: 100, // 100 requêtes
      message: 'Trop de requêtes. Veuillez patienter.',
    },
  },
  
  // Identifiant pour le rate limiting
  identifier: (req: any) => {
    // Utiliser l'IP ou l'ID utilisateur
    return req.headers.get('x-forwarded-for') || req.ip || 'unknown'
  },
} as const

/**
 * Configuration de validation
 */
export const validationConfig = {
  // Longueurs maximales
  maxLengths: {
    email: 255,
    password: 128,
    firstName: 100,
    lastName: 100,
    question: 2000,
    text: 10000,
  },
  
  // Patterns de validation
  patterns: {
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    password: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
    phone: /^\+?[1-9]\d{1,14}$/,
  },
  
  // Messages d'erreur
  messages: {
    required: 'Ce champ est requis',
    email: 'Adresse email invalide',
    password: 'Le mot de passe doit contenir au moins 8 caractères, une majuscule, une minuscule, un chiffre et un caractère spécial',
    minLength: (min: number) => `Minimum ${min} caractères requis`,
    maxLength: (max: number) => `Maximum ${max} caractères autorisés`,
  },
} as const

/**
 * Configuration de sanitization
 */
export const sanitizationConfig = {
  // Caractères à échapper
  escapeMap: {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#x27;',
    '/': '&#x2F;',
  },
  
  // Tags HTML autorisés (whitelist)
  allowedTags: [
    'p', 'br', 'strong', 'em', 'u', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'ul', 'ol', 'li', 'a', 'blockquote', 'code', 'pre',
  ],
  
  // Attributs autorisés
  allowedAttributes: {
    a: ['href', 'title', 'target'],
    img: ['src', 'alt', 'title'],
  },
} as const

/**
 * Configuration CSRF
 */
export const csrfConfig = {
  // Secret pour générer les tokens CSRF
  secret: process.env.CSRF_SECRET || 'change-me-in-production',
  
  // TTL du token (en secondes)
  ttl: 3600, // 1 heure
  
  // Header name
  headerName: 'X-CSRF-Token',
  
  // Cookie name
  cookieName: 'csrf-token',
  
  // Options du cookie
  cookieOptions: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
    path: '/',
  },
} as const

/**
 * Configuration d'audit logging
 */
export const auditConfig = {
  // Événements à logger
  events: [
    'LOGIN_SUCCESS',
    'LOGIN_FAILURE',
    'LOGOUT',
    'PASSWORD_CHANGE',
    'ATTESTATION_CREATE',
    'ATTESTATION_DOWNLOAD',
    'CHAT_MESSAGE',
    'DATA_ACCESS',
    'ERROR',
  ] as const,
  
  // Niveaux de log
  levels: {
    info: ['LOGIN_SUCCESS', 'LOGOUT', 'ATTESTATION_CREATE'],
    warning: ['LOGIN_FAILURE', 'RATE_LIMIT'],
    error: ['ERROR', 'SECURITY_VIOLATION'],
  },
  
  // Rétention (en jours)
  retention: 90,
} as const

/**
 * Configuration de session
 */
export const sessionConfig = {
  // Durée de la session (en secondes)
  maxAge: 24 * 60 * 60, // 24 heures
  
  // Options du cookie
  cookieOptions: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
    path: '/',
  },
  
  // Refresh token
  refreshToken: {
    enabled: true,
    maxAge: 7 * 24 * 60 * 60, // 7 jours
  },
} as const

