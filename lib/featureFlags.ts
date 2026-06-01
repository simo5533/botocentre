/**
 * Feature Flags
 * 
 * Centralized feature flag management
 */

export function isDashboardV2Enabled(): boolean {
  if (process.env.NEXT_PUBLIC_DASHBOARD_V2 === 'false') return false
  return true
}

export function isChatProUIEnabled(): boolean {
  return process.env.NEXT_PUBLIC_CHAT_PRO_UI === 'true'
}

export function isAdminV2Enabled(): boolean {
  return process.env.NEXT_PUBLIC_ADMIN_V2 === 'true'
}

/**
 * Check if advanced visual effects should be enabled
 * 
 * Respects prefers-reduced-motion and environment variable
 * Safe for use in client components
 */
export function shouldEnableAdvancedEffects(): boolean {
  // Check environment variable first
  const envEnabled = process.env.NEXT_PUBLIC_ADVANCED_EFFECTS === 'true'
  
  // If env var is not set, default to false for safety
  if (process.env.NEXT_PUBLIC_ADVANCED_EFFECTS === undefined) {
    return false
  }
  
  // If called in client, respect prefers-reduced-motion
  if (typeof window !== 'undefined') {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion) {
      return false
    }
  }
  
  return envEnabled
}
