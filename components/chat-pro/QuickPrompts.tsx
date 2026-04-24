/**
 * Quick Prompts Component
 * 
 * Chips and cards for quick actions
 */

"use client"

import { memo } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'
import type { QuickPrompt } from '@/lib/chat-pro/types'
import { shouldEnableAdvancedEffects } from '@/lib/chat-pro/featureFlags'

export interface QuickPromptsProps {
  prompts: QuickPrompt[]
  onSelect: (prompt: QuickPrompt) => void
  className?: string
}

export const QuickPrompts = memo(function QuickPrompts({
  prompts,
  onSelect,
  className,
}: QuickPromptsProps) {
  const enableEffects = shouldEnableAdvancedEffects()

  return (
    <div className={cn('flex flex-wrap gap-2', className)}>
      {prompts.map((prompt, index) => (
        <motion.button
          key={prompt.id}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: index * 0.05, duration: 0.2 }}
          whileHover={enableEffects ? { scale: 1.05, y: -2 } : {}}
          whileTap={{ scale: 0.98 }}
          onClick={() => onSelect(prompt)}
          className={cn(
            'px-4 py-2 rounded-full',
            'bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl',
            'border border-emerald-500/20',
            'text-sm font-medium text-slate-900 dark:text-white',
            'shadow-md shadow-emerald-500/5',
            'transition-all duration-300',
            'hover:border-emerald-500/40 hover:shadow-lg hover:shadow-emerald-500/10',
            'focus:outline-none focus:ring-2 focus:ring-emerald-500/50'
          )}
        >
          {prompt.icon && <span className="mr-2">{prompt.icon}</span>}
          {prompt.label}
        </motion.button>
      ))}
    </div>
  )
})

