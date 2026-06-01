/**
 * PageHeader Component
 * 
 * Consistent page header with title, subtitle, and optional actions
 */

"use client"

import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

interface PageHeaderProps {
  title: React.ReactNode
  subtitle?: React.ReactNode
  actions?: React.ReactNode
  className?: string
}

export function PageHeader({ title, subtitle, actions, className }: PageHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn(
        'flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between mb-4 sm:mb-6',
        className,
      )}
    >
      <div className="min-w-0">
        <h1 className="portal-title flex flex-wrap items-center gap-2 text-xl sm:text-2xl">{title}</h1>
        {subtitle && <p className="text-sm text-slate-600 mt-1">{subtitle}</p>}
      </div>
      {actions && (
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:shrink-0 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end [&_button]:w-full sm:[&_button]:w-auto">
          {actions}
        </div>
      )}
    </motion.div>
  )
}
