/**
 * Activity Feed Component
 * 
 * Shows recent activities with empty state handling
 */

"use client"

import { memo } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'
import type { ActivityItem } from '@/lib/dashboard/mockData'
import { EmptyListState } from '@/components/ui/empty-state'

export interface ActivityFeedProps {
  activities: ActivityItem[]
  isLoading?: boolean
  className?: string
}

export const ActivityFeed = memo(function ActivityFeed({
  activities,
  isLoading = false,
  className,
}: ActivityFeedProps) {
  if (isLoading) {
    return (
      <div className={cn('space-y-3', className)}>
        {[...Array(3)].map((_, i) => (
          <div
            key={i}
            className="h-16 rounded-xl bg-slate-200 dark:bg-slate-700 animate-pulse"
          />
        ))}
      </div>
    )
  }

  if (activities.length === 0) {
    return (
      <div className={className}>
        <EmptyListState
          title="Aucune activité récente"
          description="Vos activités récentes apparaîtront ici"
        />
      </div>
    )
  }

  const formatTime = (date: Date) => {
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(minutes / 60)
    const days = Math.floor(hours / 24)

    if (minutes < 1) return 'À l\'instant'
    if (minutes < 60) return `Il y a ${minutes} min`
    if (hours < 24) return `Il y a ${hours}h`
    if (days < 7) return `Il y a ${days}j`
    return date.toLocaleDateString('fr-FR')
  }

  return (
    <div className={cn('space-y-3', className)}>
      {activities.map((activity, index) => (
        <motion.div
          key={activity.id}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: index * 0.1, duration: 0.3 }}
          className={cn(
            'rounded-xl border border-emerald-500/20 bg-white/70 dark:bg-slate-900/70',
            'backdrop-blur-xl p-4 shadow-sm shadow-emerald-500/5',
            'flex items-start gap-4',
            'transition-all duration-300 hover:shadow-md hover:border-emerald-500/30'
          )}
        >
          <span className="text-2xl flex-shrink-0" role="img" aria-label={activity.type}>
            {activity.icon}
          </span>
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-slate-900 dark:text-white mb-1">
              {activity.title}
            </h4>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">
              {activity.description}
            </p>
            <span className="text-xs text-slate-500 dark:text-slate-500">
              {formatTime(activity.timestamp)}
            </span>
          </div>
        </motion.div>
      ))}
    </div>
  )
})

