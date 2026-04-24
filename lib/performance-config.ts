/**
 * Configuration de Performance Avancée
 * 
 * Optimisations expert-level pour les performances
 */

/**
 * Configuration pour le code splitting
 */
export const codeSplittingConfig = {
  // Composants à lazy load
  lazyComponents: [
    'AttestationsSection',
    'DocumentsSection',
    'InscriptionsSection',
    'CalendarSection',
    'SupportSection',
    'ChatAssistant', // Si pas utilisé immédiatement
  ],
  
  // Routes à preload
  preloadRoutes: [
    '/dashboard',
    '/dashboard/attestations',
    '/dashboard/documents',
  ],
  
  // Chunk size target (KB)
  maxChunkSize: 200,
} as const

/**
 * Configuration pour le caching
 */
export const cacheConfig = {
  // Cache TTL (Time To Live) en secondes
  ttl: {
    static: 31536000, // 1 an
    api: 300, // 5 minutes
    user: 600, // 10 minutes
    chat: 30, // 30 secondes
  },
  
  // Stratégies de cache
  strategy: {
    static: 'cache-first',
    api: 'stale-while-revalidate',
    user: 'cache-first',
  },
} as const

/**
 * Configuration pour les images
 */
export const imageConfig = {
  formats: ['image/avif', 'image/webp'] as const,
  sizes: {
    thumbnail: '150px',
    small: '300px',
    medium: '600px',
    large: '1200px',
    xlarge: '1920px',
  },
  quality: 85,
  placeholder: 'blur' as const,
} as const

/**
 * Configuration pour les fonts
 */
export const fontConfig = {
  display: 'swap' as const,
  preload: true,
  subsets: ['latin'],
} as const

/**
 * Configuration pour les animations
 */
export const animationConfig = {
  // Réduire les animations sur les appareils lents
  respectReducedMotion: true,
  
  // Durées optimales
  durations: {
    fast: 150,
    base: 200,
    slow: 300,
  },
  
  // Utiliser will-change stratégiquement
  useWillChange: true,
} as const

/**
 * Configuration pour le bundle
 */
export const bundleConfig = {
  // Analyse du bundle
  analyze: process.env.ANALYZE === 'true',
  
  // Compression
  compress: true,
  minify: true,
  
  // Tree shaking
  treeShaking: true,
  
  // Source maps (désactivés en production)
  sourceMaps: process.env.NODE_ENV === 'development',
} as const

/**
 * Configuration pour le service worker (PWA)
 */
export const pwaConfig = {
  enabled: process.env.NODE_ENV === 'production',
  cacheStrategy: 'network-first' as const,
  offlineFallback: '/offline',
} as const

/**
 * Configuration pour React Query
 */
export const reactQueryConfig = {
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      retry: 1,
    },
    mutations: {
      retry: 0,
    },
  },
} as const

/**
 * Configuration pour les métriques de performance
 */
export const performanceMetrics = {
  // Web Vitals targets
  targets: {
    lcp: 2500, // Largest Contentful Paint (ms)
    fid: 100, // First Input Delay (ms)
    cls: 0.1, // Cumulative Layout Shift
    fcp: 1800, // First Contentful Paint (ms)
    tti: 3800, // Time to Interactive (ms)
  },
  
  // Monitoring
  enableMonitoring: process.env.NODE_ENV === 'production',
  sampleRate: 0.1, // 10% des utilisateurs
} as const

