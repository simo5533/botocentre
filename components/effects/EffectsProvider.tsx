"use client"

/**
 * Effects Provider - Premium Luxury
 * 
 * Provides visual effects based on user preferences
 * - Animated background
 * - Applies preferences from backend
 */

import { useEffect, useState } from 'react'
import { AnimatedBackground } from './AnimatedBackground'
import { usePreferences } from '@/hooks/usePreferences'

interface EffectsProviderProps {
  children: React.ReactNode
}

export function EffectsProvider({ children }: EffectsProviderProps) {
  const { preferences, loading } = usePreferences()
  const [shouldShowEffects, setShouldShowEffects] = useState(false)

  useEffect(() => {
    if (loading) return

    // Check if effects should be enabled
    const effectsEnabled = preferences.effectsLevel !== 'off'
    const backgroundEnabled = preferences.animatedBackground && effectsEnabled

    setShouldShowEffects(backgroundEnabled)
  }, [preferences, loading])

  // Heuristic: Disable on low-end devices or small screens
  useEffect(() => {
    if (typeof window === 'undefined') return

    const checkDevice = () => {
      // Check for low-end device indicators
      const isLowEnd = 
        navigator.hardwareConcurrency <= 2 || // Low CPU cores
        (navigator as any).deviceMemory && (navigator as any).deviceMemory <= 2 // Low RAM
      
      const isSmallScreen = window.innerWidth < 768

      if (isLowEnd || isSmallScreen) {
        setShouldShowEffects(false)
      }
    }

    checkDevice()
    window.addEventListener('resize', checkDevice)
    return () => window.removeEventListener('resize', checkDevice)
  }, [])

  return (
    <>
      {shouldShowEffects && (
        <AnimatedBackground
          intensity={preferences.effectsLevel === 'high' ? 'high' : preferences.effectsLevel === 'low' ? 'low' : 'medium'}
          enableParticles={preferences.enableParticles}
        />
      )}
      {children}
    </>
  )
}

