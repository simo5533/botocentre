/**
 * Composer Component
 * 
 * Premium input with attachments, voice, and actions
 */

"use client"

import { memo, useState, useRef, KeyboardEvent } from 'react'
import { motion } from 'framer-motion'
import { Send, Mic } from 'lucide-react'
import { cn } from '@/lib/utils'
import { shouldEnableAdvancedEffects } from '@/lib/chat-pro/featureFlags'

export interface ComposerProps {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  onVoiceStart?: () => void
  onVoiceStop?: () => void
  isVoiceActive?: boolean
  isDisabled?: boolean
  placeholder?: string
  className?: string
}

export const Composer = memo(function Composer({
  value,
  onChange,
  onSubmit,
  onVoiceStart,
  onVoiceStop,
  isVoiceActive = false,
  isDisabled = false,
  placeholder = 'Tapez votre message...',
  className,
}: ComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [isFocused, setIsFocused] = useState(false)
  const enableEffects = shouldEnableAdvancedEffects()

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (value.trim() && !isDisabled) {
        onSubmit()
      }
    }
  }

  const handleSubmit = () => {
    if (value.trim() && !isDisabled) {
      onSubmit()
    }
  }

  return (
    <div className={cn('relative', className)}>
      <motion.div
        initial={false}
        animate={{
          borderColor: isFocused
            ? 'rgba(16, 185, 129, 0.4)'
            : 'rgba(16, 185, 129, 0.2)',
        }}
        className={cn(
          'relative rounded-2xl border-2 bg-white/70 dark:bg-slate-900/70',
          'backdrop-blur-xl shadow-lg shadow-emerald-500/5',
          'transition-all duration-300',
          enableEffects && isFocused && 'shadow-xl shadow-emerald-500/10'
        )}
      >
        {/* Textarea */}
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          disabled={isDisabled}
          placeholder={placeholder}
          rows={1}
          className={cn(
            'w-full resize-none bg-transparent px-4 py-3 pr-24',
            'text-slate-900 dark:text-white placeholder:text-slate-400',
            'focus:outline-none',
            'disabled:opacity-50 disabled:cursor-not-allowed'
          )}
          style={{
            minHeight: '52px',
            maxHeight: '200px',
          }}
          onInput={(e) => {
            const target = e.target as HTMLTextAreaElement
            target.style.height = 'auto'
            target.style.height = `${Math.min(target.scrollHeight, 200)}px`
          }}
        />

        {/* Actions */}
        <div className="absolute right-2 bottom-2 flex items-center gap-2">
          {/* Voice button */}
          {onVoiceStart && onVoiceStop && (
            <button
              onClick={isVoiceActive ? onVoiceStop : onVoiceStart}
              className={cn(
                'p-2 rounded-lg transition-all duration-300',
                isVoiceActive
                  ? 'bg-red-500 text-white animate-pulse'
                  : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20'
              )}
              aria-label={isVoiceActive ? 'Stop recording' : 'Start recording'}
            >
              <Mic className="w-4 h-4" />
            </button>
          )}

          {/* Send button */}
          <button
            onClick={handleSubmit}
            disabled={!value.trim() || isDisabled}
            className={cn(
              'p-2 rounded-lg transition-all duration-300',
              value.trim() && !isDisabled
                ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                : 'bg-slate-200 dark:bg-slate-700 text-slate-400 cursor-not-allowed'
            )}
            aria-label="Send"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </motion.div>

      {/* Character count (optional) */}
      {value.length > 0 && (
        <div className="mt-1 text-xs text-slate-500 text-right">
          {value.length} caractères
        </div>
      )}
    </div>
  )
})

