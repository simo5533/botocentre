"use client"

/**
 * Appearance Settings Page - Visual Personalization
 * 
 * Allows users to customize:
 * - Theme (light/dark/system)
 * - Effects level (off/low/medium/high)
 * - Accent color
 * - Individual effect toggles
 */

import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { HolographicCard } from '@/components/effects/HolographicCard'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'

type Preferences = {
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

export default function AppearanceSettingsPage() {
  const { student } = useAuth()
  const [preferences, setPreferences] = useState<Preferences | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadPreferences()
  }, [])

  const loadPreferences = async () => {
    try {
      const res = await fetch('/api/preferences', {
        credentials: 'include',
      })
      if (res.ok) {
        const data = await res.json()
        setPreferences(data.data?.preferences || null)
      }
    } catch (error) {
      console.error('Error loading preferences:', error)
    } finally {
      setLoading(false)
    }
  }

  const savePreferences = async (updates: Partial<Preferences>) => {
    setSaving(true)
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
        toast.success('Préférences sauvegardées')
      } else {
        toast.error('Erreur lors de la sauvegarde')
      }
    } catch (error) {
      console.error('Error saving preferences:', error)
      toast.error('Erreur lors de la sauvegarde')
    } finally {
      setSaving(false)
    }
  }

  const updatePreference = (key: keyof Preferences, value: any) => {
    if (!preferences) return
    const updated = { ...preferences, [key]: value }
    setPreferences(updated)
    savePreferences({ [key]: value })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
      </div>
    )
  }

  if (!preferences) {
    return <div>Erreur de chargement des préférences</div>
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-slate-900 dark:text-slate-100 mb-2">
          Apparence
        </h1>
        <p className="text-slate-600 dark:text-slate-400">
          Personnalisez l'apparence et les effets visuels de l'application
        </p>
      </div>

      <div className="space-y-6">
        {/* Theme */}
        <HolographicCard>
          <CardHeader>
            <CardTitle>Thème</CardTitle>
            <CardDescription>Choisissez votre thème préféré</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label htmlFor="theme">Thème</Label>
                <Select
                  value={preferences.theme}
                  onValueChange={(value) => updatePreference('theme', value as Preferences['theme'])}
                >
                  <SelectTrigger id="theme">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="light">Clair</SelectItem>
                    <SelectItem value="dark">Sombre</SelectItem>
                    <SelectItem value="system">Système</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </HolographicCard>

        {/* Effects Level */}
        <HolographicCard>
          <CardHeader>
            <CardTitle>Niveau d'effets</CardTitle>
            <CardDescription>Contrôlez l'intensité des effets visuels</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label htmlFor="effectsLevel">Niveau d'effets</Label>
                <Select
                  value={preferences.effectsLevel}
                  onValueChange={(value) => updatePreference('effectsLevel', value as Preferences['effectsLevel'])}
                >
                  <SelectTrigger id="effectsLevel">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="off">Désactivé</SelectItem>
                    <SelectItem value="low">Faible</SelectItem>
                    <SelectItem value="medium">Moyen</SelectItem>
                    <SelectItem value="high">Élevé</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="reduceMotion">Réduire les animations</Label>
                  <p className="text-sm text-slate-500">
                    Désactive les animations même si le système les autorise
                  </p>
                </div>
                <Switch
                  id="reduceMotion"
                  checked={preferences.reduceMotion}
                  onCheckedChange={(checked) => updatePreference('reduceMotion', checked)}
                />
              </div>
            </div>
          </CardContent>
        </HolographicCard>

        {/* Background Effects */}
        <HolographicCard>
          <CardHeader>
            <CardTitle>Effets d'arrière-plan</CardTitle>
            <CardDescription>Personnalisez l'arrière-plan animé</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="animatedBackground">Arrière-plan animé</Label>
                  <p className="text-sm text-slate-500">
                    Active l'effet de gradient mesh / aurora
                  </p>
                </div>
                <Switch
                  id="animatedBackground"
                  checked={preferences.animatedBackground}
                  onCheckedChange={(checked) => updatePreference('animatedBackground', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="enableParticles">Particules</Label>
                  <p className="text-sm text-slate-500">
                    Active les particules flottantes (très léger)
                  </p>
                </div>
                <Switch
                  id="enableParticles"
                  checked={preferences.enableParticles}
                  onCheckedChange={(checked) => updatePreference('enableParticles', checked)}
                />
              </div>
            </div>
          </CardContent>
        </HolographicCard>

        {/* Card Effects */}
        <HolographicCard>
          <CardHeader>
            <CardTitle>Effets de cartes</CardTitle>
            <CardDescription>Personnalisez les effets sur les cartes</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="enable3DTilt">Inclinaison 3D</Label>
                  <p className="text-sm text-slate-500">
                    Active l'inclinaison 3D au survol
                  </p>
                </div>
                <Switch
                  id="enable3DTilt"
                  checked={preferences.enable3DTilt}
                  onCheckedChange={(checked) => updatePreference('enable3DTilt', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="enableShimmer">Effet Shimmer</Label>
                  <p className="text-sm text-slate-500">
                    Active l'effet de brillance sur les bordures
                  </p>
                </div>
                <Switch
                  id="enableShimmer"
                  checked={preferences.enableShimmer}
                  onCheckedChange={(checked) => updatePreference('enableShimmer', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="enableGlassmorphism">Glassmorphism</Label>
                  <p className="text-sm text-slate-500">
                    Active l'effet de verre sur les cartes
                  </p>
                </div>
                <Switch
                  id="enableGlassmorphism"
                  checked={preferences.enableGlassmorphism}
                  onCheckedChange={(checked) => updatePreference('enableGlassmorphism', checked)}
                />
              </div>
            </div>
          </CardContent>
        </HolographicCard>

        {/* Save Button */}
        <div className="flex justify-end">
          <Button
            onClick={() => savePreferences(preferences)}
            disabled={saving}
            className="btn-holographic text-white"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Sauvegarde...
              </>
            ) : (
              'Sauvegarder'
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}

