"use client"

/**
 * usePreferences Hook
 * 
 * Hook to access and update user preferences
 */

import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'

export type Preferences = {
  theme: 'light' | 'dark' | 'system'
  effectsLevel: 'off' | 'low' | 'medium' | 'high'
  reduceMotion: boolean
  accentColor: string | null
  animatedBackground: boolean
  enableParticles: boolean
  enable3DTilt: boolean
  enableShimmer: boolean
  enableGlassmorphism: boolean
}

const defaultPreferences: Preferences = {
  theme: 'system',
  effectsLevel: 'medium',
  reduceMotion: false,
  accentColor: null,
  animatedBackground: true,
  enableParticles: false,
  enable3DTilt: true,
  enableShimmer: true,
  enableGlassmorphism: true,
}

export function usePreferences() {
  const { student } = useAuth()
  const [preferences, setPreferences] = useState<Preferences | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (student) {
      loadPreferences()
    } else {
      setPreferences(null)
      setLoading(false)
    }
  }, [student])

  const loadPreferences = async () => {
    try {
      const res = await fetch('/api/preferences', {
        credentials: 'include',
      })
      if (res.ok) {
        const data = await res.json()
        setPreferences(data.data?.preferences || defaultPreferences)
      } else {
        setPreferences(defaultPreferences)
      }
    } catch (error) {
      console.error('Error loading preferences:', error)
      setPreferences(defaultPreferences)
    } finally {
      setLoading(false)
    }
  }

  const updatePreferences = async (updates: Partial<Preferences>) => {
    try {
      const res = await fetch('/api/preferences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(updates),
      })

      if (res.ok) {
        const data = await res.json()
        setPreferences(data.data?.preferences)
        return true
      }
      return false
    } catch (error) {
      console.error('Error updating preferences:', error)
      return false
    }
  }

  return {
    preferences: preferences || defaultPreferences,
    loading,
    updatePreferences,
    reload: loadPreferences,
  }
}

