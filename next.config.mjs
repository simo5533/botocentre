/** @type {import('next').NextConfig} */
const isDev = process.env.NODE_ENV === 'development'
// Vercel gère son propre packaging ; standalone est pour Docker / hébergement Node classique
const isVercel = process.env.VERCEL === '1'

const nextConfig = {
  typescript: {
    // Don't ignore build errors - we want to catch all TypeScript issues
    ignoreBuildErrors: false,
  },
  images: {
    // Enable image optimization with modern formats
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 31536000, // 1 year for static images
    dangerouslyAllowSVG: false,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    // Disable image optimization in dev for faster reloads
    unoptimized: isDev,
  },
  // Enable standalone output for Docker (only in production, not on Vercel)
  ...(isDev || isVercel ? {} : { output: 'standalone' }),
  // Compression (only in production for faster dev)
  compress: !isDev,
  // Remove X-Powered-By header
  poweredByHeader: false,
  // React strict mode for better development
  reactStrictMode: true,
  // Server external packages (moved from experimental in Next.js 16)
  // Prisma must be externalized for proper bundling with Turbopack
  serverExternalPackages: ['@prisma/client', 'prisma', 'ioredis', 'xlsx'],
  
  // Experimental features for performance
  experimental: {
    // Optimize package imports
    optimizePackageImports: [
      'lucide-react',
      '@radix-ui/react-icons',
      'framer-motion',
      'recharts',
    ],
    // Faster refresh in development
    ...(isDev ? {
      // Reduce memory usage in dev
      memoryBasedWorkersCount: true,
    } : {}),
  },
  
  // Turbopack configuration (Next.js 16 uses Turbopack by default)
  turbopack: {
    // Turbopack handles optimization automatically
    // No need for custom webpack config
  },
  
  // Exclude files from watch in development for faster reloads
  ...(isDev ? {
    // Webpack config for development only (fallback if Turbopack not used)
    webpack: (config, { isServer }) => {
      // Ignore markdown files and other non-source files
      config.watchOptions = {
        ...config.watchOptions,
        ignored: [
          '**/node_modules/**',
          '**/.next/**',
          '**/out/**',
          '**/coverage/**',
          '**/*.md',
          '**/docs/**',
          '**/__tests__/**',
          '**/scripts/**',
          '**/prisma/migrations/**',
        ],
      }
      return config
    },
  } : {}),
  
  // Enable instrumentation for Sentry (moved to instrumentation.ts file)
  // instrumentationHook: true, // Not a valid Next.js config option
  // Headers for all responses
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
        ],
      },
    ]
  },
}

export default nextConfig
