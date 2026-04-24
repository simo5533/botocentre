/**
 * Voice Orb Component
 * 
 * Glowing AI orb for voice mode with waveform animation
 */

"use client"

import { memo } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'
import { shouldEnableAdvancedEffects } from '@/lib/chat-pro/featureFlags'
import type { VoiceState } from '@/lib/chat-pro/types'

export interface VoiceOrbProps {
  state: VoiceState
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export const VoiceOrb = memo(function VoiceOrb({
  state,
  size = 'lg',
  className,
}: VoiceOrbProps) {
  const enableEffects = shouldEnableAdvancedEffects()
  const { isListening, isThinking } = state

  const sizeClasses = {
    sm: 'w-32 h-32',
    md: 'w-48 h-48',
    lg: 'w-64 h-64',
  }

  return (
    <div className={cn('relative flex items-center justify-center', className)}>
      {/* Orb */}
      <motion.div
        animate={
          enableEffects
            ? {
                scale: isListening || isThinking ? [1, 1.1, 1] : 1,
                opacity: [0.8, 1, 0.8],
              }
            : {}
        }
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className={cn(
          'relative rounded-full',
          'bg-gradient-to-br from-emerald-400 via-emerald-500 to-emerald-600',
          'shadow-2xl shadow-emerald-500/50',
          'before:absolute before:inset-0 before:rounded-full before:bg-gradient-to-br before:from-emerald-300/50 before:to-transparent before:blur-xl',
          sizeClasses[size]
        )}
      >
        {/* Inner glow */}
        <div className="absolute inset-0 rounded-full bg-emerald-400/30 blur-xl" />

        {/* Pulsing ring (listening) */}
        {isListening && enableEffects && (
          <>
            <motion.div
              animate={{ scale: [1, 1.5, 2], opacity: [0.8, 0.4, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="absolute inset-0 rounded-full border-2 border-emerald-400"
            />
            <motion.div
              animate={{ scale: [1, 1.3, 1.6], opacity: [0.6, 0.3, 0] }}
              transition={{ duration: 2, repeat: Infinity, delay: 0.3 }}
              className="absolute inset-0 rounded-full border-2 border-emerald-300"
            />
          </>
        )}

        {/* Orbital rotation (thinking) */}
        {isThinking && enableEffects && (
          <div className="absolute inset-0">
            {[...Array(3)].map((_, i) => (
              <motion.div
                key={i}
                animate={{ rotate: 360 }}
                transition={{
                  duration: 3 + i,
                  repeat: Infinity,
                  ease: 'linear',
                }}
                className="absolute inset-0"
              >
                <div
                  className="absolute top-0 left-1/2 w-2 h-2 rounded-full bg-emerald-300"
                  style={{ transform: 'translateX(-50%) translateY(-50%)' }}
                />
              </motion.div>
            ))}
          </div>
        )}

        {/* Center icon */}
        <div className="absolute inset-0 flex items-center justify-center">
          {isListening ? (
            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 0.5, repeat: Infinity }}
              className="text-4xl"
            >
              🎤
            </motion.div>
          ) : isThinking ? (
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
              className="text-4xl"
            >
              ⚡
            </motion.div>
          ) : (
            <div className="text-4xl">💬</div>
          )}
        </div>
      </motion.div>

      {/* Waveform (listening) */}
      {isListening && enableEffects && (
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-full mt-4 flex gap-1">
          {[...Array(5)].map((_, i) => (
            <motion.div
              key={i}
              animate={{
                height: [8, 24, 8],
                opacity: [0.5, 1, 0.5],
              }}
              transition={{
                duration: 0.8,
                repeat: Infinity,
                delay: i * 0.1,
                ease: 'easeInOut',
              }}
              className="w-1 bg-emerald-400 rounded-full"
            />
          ))}
        </div>
      )}
    </div>
  )
})

