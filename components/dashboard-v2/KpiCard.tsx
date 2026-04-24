/**
 * KPI Card Component
 * 
 * Premium KPI card with glassmorphism and subtle animations
 */

"use client"

import { memo } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'
import { shouldEnableAdvancedEffects } from '@/lib/featureFlags'

export interface KpiCardProps {
  label: string
  value: string | number
  change?: number
  icon: string
  trend?: 'up' | 'down' | 'neutral'
  isLoading?: boolean
  className?: string
}

export const KpiCard = memo(function KpiCard({
  label,
  value,
  change,
  icon,
  trend = 'neutral',
  isLoading = false,
  className,
}: KpiCardProps) {
  const enableEffects = shouldEnableAdvancedEffects()

  if (isLoading) {
    return (
      <div
        className={cn(
          'relative rounded-2xl border border-emerald-500/20 bg-white/50 dark:bg-slate-900/50',
          'backdrop-blur-xl p-6 shadow-lg shadow-emerald-500/5',
          'animate-pulse',
          className
        )}
      >
        <div className="h-4 w-24 bg-slate-200 dark:bg-slate-700 rounded mb-4" />
        <div className="h-8 w-32 bg-slate-200 dark:bg-slate-700 rounded mb-2" />
        <div className="h-3 w-16 bg-slate-200 dark:bg-slate-700 rounded" />
      </div>
    )
  }

  const changeColor =
    trend === 'up'
      ? 'text-emerald-600 dark:text-emerald-400'
      : trend === 'down'
        ? 'text-red-600 dark:text-red-400'
        : 'text-slate-600 dark:text-slate-400'

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      whileHover={enableEffects ? { y: -2, scale: 1.02 } : {}}
      className={cn(
        'relative rounded-2xl border border-emerald-500/20 bg-white/70 dark:bg-slate-900/70',
        'backdrop-blur-xl p-6 shadow-lg shadow-emerald-500/5',
        'transition-all duration-300',
        'hover:border-emerald-500/30 hover:shadow-xl hover:shadow-emerald-500/10',
        className
      )}
    >
      {/* Subtle gradient border on hover */}
      {enableEffects && (
        <div
          className="absolute inset-0 rounded-2xl opacity-0 hover:opacity-100 transition-opacity duration-300"
          style={{
            background:
              'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(16, 185, 129, 0.05) 100%)',
          }}
        />
      )}

      <div className="relative z-10">
        {/* Icon and Label */}
        <div className="flex items-center justify-between mb-4">
          <span className="text-2xl" role="img" aria-label={label}>
            {icon}
          </span>
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wide">
            {label}
          </span>
        </div>

        {/* Value */}
        <div className="mb-2">
          <span className="text-3xl font-bold text-slate-900 dark:text-white">
            {typeof value === 'number' ? value.toLocaleString() : value}
          </span>
        </div>

        {/* Change indicator */}
        {change !== undefined && (
          <div className={cn('text-sm font-medium', changeColor)}>
            {trend === 'up' && '↑ '}
            {trend === 'down' && '↓ '}
            {change !== 0 && `${Math.abs(change)}%`}
            {change === 0 && 'Aucun changement'}
          </div>
        )}
      </div>
    </motion.div>
  )
})

