/**
 * Quick Actions Component
 * 
 * Grid of quick action buttons with premium styling
 */

"use client"

import { memo } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { shouldEnableAdvancedEffects } from '@/lib/featureFlags'
import type { QuickAction } from '@/lib/dashboard/mockData'

export interface QuickActionsProps {
  actions: QuickAction[]
  isLoading?: boolean
  className?: string
}

export const QuickActions = memo(function QuickActions({
  actions,
  isLoading = false,
  className,
}: QuickActionsProps) {
  const router = useRouter()
  const enableEffects = shouldEnableAdvancedEffects()

  if (isLoading) {
    return (
      <div className={cn('grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4', className)}>
        {[...Array(5)].map((_, i) => (
          <div
            key={i}
            className="h-24 rounded-xl bg-slate-200 dark:bg-slate-700 animate-pulse"
          />
        ))}
      </div>
    )
  }

  const handleClick = (action: QuickAction) => {
    if (action.href.startsWith('/dashboard')) {
      const url = new URL(action.href, window.location.origin)
      const section = url.searchParams.get('section')
      if (section) {
        router.push(`/dashboard?section=${section}`)
      } else {
        router.push(action.href)
      }
    } else {
      router.push(action.href)
    }
  }

  return (
    <div className={cn('grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4', className)}>
      {actions.map((action, index) => (
        <motion.button
          key={action.id}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: index * 0.05, duration: 0.2 }}
          whileHover={enableEffects ? { y: -4, scale: 1.05 } : {}}
          whileTap={{ scale: 0.98 }}
          onClick={() => handleClick(action)}
          className={cn(
            'relative rounded-xl border border-emerald-500/20 bg-white/70 dark:bg-slate-900/70',
            'backdrop-blur-xl p-4 shadow-md shadow-emerald-500/5',
            'flex flex-col items-center justify-center gap-2',
            'transition-all duration-300',
            'hover:border-emerald-500/40 hover:shadow-lg hover:shadow-emerald-500/10',
            'focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:ring-offset-2',
            'group'
          )}
        >
          {/* Micro shine on hover (primary CTA only) */}
          {enableEffects && (
            <div
              className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"
              style={{
                background:
                  'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, transparent 50%)',
              }}
            />
          )}

          <span className="relative z-10 text-3xl" role="img" aria-label={action.label}>
            {action.icon}
          </span>
          <span className="relative z-10 text-sm font-semibold text-slate-900 dark:text-white text-center">
            {action.label}
          </span>
          {action.description && (
            <span className="relative z-10 text-xs text-slate-600 dark:text-slate-400 text-center line-clamp-2">
              {action.description}
            </span>
          )}
        </motion.button>
      ))}
    </div>
  )
})

