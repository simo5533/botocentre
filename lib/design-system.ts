/**
 * Design System Complet - Tokens et Utilitaires
 * 
 * Système de design professionnel et cohérent pour toute l'application
 * Basé sur Tailwind CSS avec tokens personnalisés
 */

/**
 * Design Tokens - Couleurs
 */
export const colors = {
  /** BoToSchool — échelle bleue (Tailwind blue) */
  emerald: {
    50: '#EFF6FF',
    100: '#DBEAFE',
    200: '#BFDBFE',
    300: '#93C5FD',
    400: '#60A5FA',
    500: '#3B82F6',
    600: '#2563EB',
    700: '#1D4ED8',
    800: '#1E40AF',
    900: '#1E3A8A',
    950: '#172554',
  },
  // Slate Scale (Neutral)
  slate: {
    50: '#F8FAFC',
    100: '#F1F5F9',
    200: '#E2E8F0',
    300: '#CBD5E1',
    400: '#94A3B8',
    500: '#64748B',
    600: '#475569',
    700: '#334155',
    800: '#1E293B',
    900: '#0F172A',
    950: '#020617',
  },
  // Semantic Colors
  semantic: {
    success: '#10B981',
    error: '#EF4444',
    warning: '#F59E0B',
    info: '#3B82F6',
  },
} as const

/**
 * Design Tokens - Typographie
 */
export const typography = {
  fontFamily: {
    sans: ['system-ui', '-apple-system', 'Inter', 'SF Pro Display', 'sans-serif'],
    mono: ['Fira Code', 'monospace'],
  },
  fontSize: {
    xs: ['0.75rem', { lineHeight: '1rem' }],
    sm: ['0.875rem', { lineHeight: '1.25rem' }],
    base: ['1rem', { lineHeight: '1.5rem' }],
    lg: ['1.125rem', { lineHeight: '1.75rem' }],
    xl: ['1.25rem', { lineHeight: '1.75rem' }],
    '2xl': ['1.5rem', { lineHeight: '2rem' }],
    '3xl': ['1.875rem', { lineHeight: '2.25rem' }],
    '4xl': ['2.25rem', { lineHeight: '2.5rem' }],
    '5xl': ['3rem', { lineHeight: '1' }],
  },
  fontWeight: {
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
    extrabold: 800,
  },
} as const

/**
 * Design Tokens - Espacements
 */
export const spacing = {
  0: '0',
  1: '0.25rem',
  2: '0.5rem',
  3: '0.75rem',
  4: '1rem',
  5: '1.25rem',
  6: '1.5rem',
  8: '2rem',
  10: '2.5rem',
  12: '3rem',
  16: '4rem',
  20: '5rem',
  24: '6rem',
  32: '8rem',
} as const

/**
 * Design Tokens - Bordures
 */
export const borderRadius = {
  none: '0',
  sm: '0.125rem',
  base: '0.25rem',
  md: '0.375rem',
  lg: '0.5rem',
  xl: '0.75rem',
  '2xl': '1rem',
  '3xl': '1.5rem',
  full: '9999px',
} as const

/**
 * Design Tokens - Ombres
 */
export const shadows = {
  sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
  base: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
  md: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
  lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
  xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
  '2xl': '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
  inner: 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.06)',
  emerald: '0 4px 14px 0 rgba(37, 99, 235, 0.18)',
  glow: '0 0 20px rgba(37, 99, 235, 0.28)',
} as const

/**
 * Design Tokens - Transitions
 */
export const transitions = {
  duration: {
    fast: '150ms',
    base: '200ms',
    slow: '300ms',
    slower: '500ms',
  },
  easing: {
    linear: 'linear',
    in: 'cubic-bezier(0.4, 0, 1, 1)',
    out: 'cubic-bezier(0, 0, 0.2, 1)',
    inOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
  },
} as const

/**
 * Design Tokens - Breakpoints
 */
export const breakpoints = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px',
} as const

/**
 * Design Tokens - Z-Index Scale
 */
export const zIndex = {
  base: 0,
  dropdown: 1000,
  sticky: 1020,
  fixed: 1030,
  modalBackdrop: 1040,
  modal: 1050,
  popover: 1060,
  tooltip: 1070,
  toast: 1080,
} as const

/**
 * Utilitaires pour générer des classes Tailwind
 */
export const cn = (...classes: (string | undefined | null | false)[]): string => {
  return classes.filter(Boolean).join(' ')
}

/**
 * Classes utilitaires pré-définies
 */
export const utilityClasses = {
  // Layout
  container: 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8',
  containerFluid: 'mx-auto px-4 sm:px-6 lg:px-8',
  
  // Cards
  card: 'bg-white rounded-xl shadow-md border border-blue-100/50 p-6',
  cardHover: 'transition-all duration-300 hover:shadow-lg hover:-translate-y-1',
  
  // Buttons
  buttonPrimary: 'bg-blue-600 text-white font-semibold px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2',
  buttonSecondary: 'bg-slate-100 text-slate-900 font-semibold px-6 py-3 rounded-lg hover:bg-slate-200 transition-colors focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2',
  buttonGhost: 'text-slate-700 font-semibold px-6 py-3 rounded-lg hover:bg-slate-100 transition-colors focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2',
  
  // Inputs
  input: 'w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-600 transition-colors',
  inputError: 'border-red-500 focus:ring-red-400',
  
  // Text
  heading1: 'text-4xl font-bold text-slate-900 tracking-tight',
  heading2: 'text-3xl font-bold text-slate-900 tracking-tight',
  heading3: 'text-2xl font-semibold text-slate-900',
  body: 'text-base text-slate-600 leading-relaxed',
  bodySmall: 'text-sm text-slate-500',
  
  // Animations
  fadeIn: 'animate-fade-in',
  slideUp: 'animate-slide-up',
  slideDown: 'animate-slide-down',
  
  // Glassmorphism
  glass: 'bg-white/70 backdrop-blur-lg border border-white/20 shadow-xl',
  glassDark: 'bg-slate-900/70 backdrop-blur-lg border border-slate-700/50 shadow-xl',
} as const

/**
 * Helpers pour les animations
 */
export const animations = {
  fadeIn: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: 0.2 },
  },
  slideUp: {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -20 },
    transition: { duration: 0.3 },
  },
  scaleIn: {
    initial: { opacity: 0, scale: 0.95 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.95 },
    transition: { duration: 0.2 },
  },
} as const

/**
 * Media queries helpers
 */
export const mediaQueries = {
  sm: `@media (min-width: ${breakpoints.sm})`,
  md: `@media (min-width: ${breakpoints.md})`,
  lg: `@media (min-width: ${breakpoints.lg})`,
  xl: `@media (min-width: ${breakpoints.xl})`,
  '2xl': `@media (min-width: ${breakpoints['2xl']})`,
} as const

/**
 * Type exports
 */
export type ColorScale = typeof colors.emerald
export type TypographyScale = typeof typography
export type SpacingScale = typeof spacing
export type BorderRadiusScale = typeof borderRadius
export type ShadowScale = typeof shadows
