/**
 * Chat Pro Feature Flags
 */

/**
 * Check if Chat Pro UI is enabled
 */
export function isChatProUIEnabled(): boolean {
  if (typeof window === 'undefined') {
    return process.env.NEXT_PUBLIC_CHAT_PRO_UI === 'true'
  }
  return process.env.NEXT_PUBLIC_CHAT_PRO_UI === 'true'
}

/**
 * Check if reduced motion is preferred
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Check if device is mobile/low-power
 */
export function isLowPowerDevice(): boolean {
  if (typeof window === 'undefined') return false
  
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  )
  
  const isLowPower = navigator.hardwareConcurrency ? navigator.hardwareConcurrency < 4 : false
  
  return isMobile || isLowPower
}

/**
 * Check if advanced effects should be enabled
 */
export function shouldEnableAdvancedEffects(): boolean {
  return !prefersReducedMotion() && !isLowPowerDevice()
}

