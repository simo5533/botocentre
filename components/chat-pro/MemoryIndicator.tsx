/**
 * Memory Indicator Component
 * 
 * Shows conversation memory summary status
 */

"use client"

import { memo } from 'react'
import { Brain } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface MemoryIndicatorProps {
  hasMemory: boolean
  summary?: string
  className?: string
}

export const MemoryIndicator = memo(function MemoryIndicator({
  hasMemory,
  summary,
  className,
}: MemoryIndicatorProps) {
  if (!hasMemory) return null

  return (
    <div
      className={cn(
        'flex items-center gap-2 px-3 py-1.5 rounded-lg',
        'bg-emerald-500/10 border border-emerald-500/20',
        'text-xs text-emerald-700 dark:text-emerald-400',
        className
      )}
      title={summary}
    >
      <Brain className="w-3.5 h-3.5" />
      <span>Mémoire de conversation active</span>
    </div>
  )
})

