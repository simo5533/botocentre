/**
 * EmptyState Component
 * 
 * Empty state with icon, title, description, and optional action
 */

"use client"

import { motion } from 'framer-motion'
import { LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description?: string
  action?: {
    label: string
    onClick: () => void
  }
  className?: string
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
      className={cn(
        'flex flex-col items-center justify-center px-4 py-10 text-center sm:py-12',
        className
      )}
    >
      <div className="mb-4 rounded-full bg-[var(--bs-primary-soft)] p-4">
        <Icon className="h-7 w-7 text-[var(--bs-primary)]" aria-hidden />
      </div>
      <h3 className="mb-2 text-base font-semibold text-[var(--bs-navy)] sm:text-lg">{title}</h3>
      {description && (
        <p className="mb-5 max-w-md text-sm leading-relaxed text-[var(--bs-text-secondary)]">
          {description}
        </p>
      )}
      {action && (
        <Button onClick={action.onClick} variant="default">
          {action.label}
        </Button>
      )}
    </motion.div>
  )
}
