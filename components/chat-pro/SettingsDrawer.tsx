/**
 * Settings Drawer Component
 * 
 * Appearance settings for Chat Pro
 */

"use client"

import { memo } from 'react'
import * as Drawer from '@radix-ui/react-dialog'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Palette, Volume2, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ChatSettings } from '@/lib/chat-pro/types'

export interface SettingsDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  settings: ChatSettings
  onSettingsChange: (settings: ChatSettings) => void
}

export const SettingsDrawer = memo(function SettingsDrawer({
  open,
  onOpenChange,
  settings,
  onSettingsChange,
}: SettingsDrawerProps) {
  const updateSetting = <K extends keyof ChatSettings>(
    key: K,
    value: ChatSettings[K]
  ) => {
    onSettingsChange({ ...settings, [key]: value })
  }

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <>
            <Drawer.Overlay asChild>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
              />
            </Drawer.Overlay>
            <Drawer.Content asChild>
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 30, stiffness: 300 }}
                className={cn(
                  'fixed right-0 top-0 bottom-0 w-full max-w-md',
                  'bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl',
                  'border-l border-emerald-500/20 shadow-2xl z-50',
                  'flex flex-col'
                )}
              >
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-emerald-500/20">
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Paramètres
                  </h2>
                  <button
                    onClick={() => onOpenChange(false)}
                    className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                  {/* Theme */}
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <Palette className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      <h3 className="font-semibold text-slate-900 dark:text-white">Thème</h3>
                    </div>
                    <div className="space-y-2">
                      {(['light', 'dark', 'auto'] as const).map((theme) => (
                        <button
                          key={theme}
                          onClick={() => updateSetting('theme', theme)}
                          className={cn(
                            'w-full px-4 py-2 rounded-lg text-left transition-colors',
                            settings.theme === theme
                              ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400'
                              : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                          )}
                        >
                          {theme === 'light' && 'Clair'}
                          {theme === 'dark' && 'Sombre'}
                          {theme === 'auto' && 'Automatique'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Effects Level */}
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      <h3 className="font-semibold text-slate-900 dark:text-white">
                        Niveau d'effets
                      </h3>
                    </div>
                    <div className="space-y-2">
                      {(['off', 'low', 'high'] as const).map((level) => (
                        <button
                          key={level}
                          onClick={() => updateSetting('effectsLevel', level)}
                          className={cn(
                            'w-full px-4 py-2 rounded-lg text-left transition-colors',
                            settings.effectsLevel === level
                              ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400'
                              : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                          )}
                        >
                          {level === 'off' && 'Désactivé'}
                          {level === 'low' && 'Faible'}
                          {level === 'high' && 'Élevé'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Voice Autoplay */}
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <Volume2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      <h3 className="font-semibold text-slate-900 dark:text-white">
                        Lecture vocale automatique
                      </h3>
                    </div>
                    <button
                      onClick={() => updateSetting('voiceAutoplay', !settings.voiceAutoplay)}
                      className={cn(
                        'w-full px-4 py-2 rounded-lg text-left transition-colors',
                        settings.voiceAutoplay
                          ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400'
                          : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                      )}
                    >
                      {settings.voiceAutoplay ? 'Activé' : 'Désactivé'}
                    </button>
                  </div>
                </div>
              </motion.div>
            </Drawer.Content>
          </>
        )}
      </AnimatePresence>
    </Drawer.Root>
  )
})

