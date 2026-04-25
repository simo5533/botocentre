/**
 * Retry Button Component
 * 
 * Inline retry button for failed messages
 */

"use client"

import { memo } from 'react'
import { RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface RetryButtonProps {
  onRetry: () => void
  isLoading?: boolean
  className?: string
}

export const RetryButton = memo(function RetryButton({
  onRetry,
  isLoading = false,
  className,
}: RetryButtonProps) {
  return (
    <button
      onClick={onRetry}
      disabled={isLoading}
      className={cn(
        'inline-flex items-center gap-2 px-3 py-1.5 rounded-lg',
        'text-sm font-medium text-blue-600 dark:text-blue-400',
        'bg-blue-500/10 hover:bg-blue-500/20',
        'transition-colors',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        className
      )}
    >
      <RefreshCw className={cn('w-4 h-4', isLoading && 'animate-spin')} />
      {isLoading ? 'Nouvelle tentative...' : 'Réessayer'}
    </button>
  )
})

