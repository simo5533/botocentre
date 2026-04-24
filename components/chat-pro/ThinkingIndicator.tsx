/**
 * Thinking Indicator Component
 * 
 * Shows AI thinking state with animated dots
 */

"use client"

import { memo } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

export interface ThinkingIndicatorProps {
  className?: string
}

export const ThinkingIndicator = memo(function ThinkingIndicator({
  className,
}: ThinkingIndicatorProps) {
  return (
    <div className={cn('flex items-center gap-2 px-4 py-2', className)}>
      <span className="text-sm text-slate-500 dark:text-slate-400">L'assistant réfléchit</span>
      <div className="flex gap-1">
        {[...Array(3)].map((_, i) => (
          <motion.div
            key={i}
            animate={{
              y: [0, -8, 0],
              opacity: [0.5, 1, 0.5],
            }}
            transition={{
              duration: 0.6,
              repeat: Infinity,
              delay: i * 0.2,
              ease: 'easeInOut',
            }}
            className="w-2 h-2 rounded-full bg-emerald-500"
          />
        ))}
      </div>
    </div>
  )
})

