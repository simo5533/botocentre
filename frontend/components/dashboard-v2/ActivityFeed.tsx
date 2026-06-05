/**
 * Activity Feed — items avec plume horizontale
 */

"use client"

import { memo } from "react"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import type { ActivityItem } from "@/lib/dashboard/mockData"
import { EmptyListState } from "@/components/ui/empty-state"
import { StudentFeatherCard } from "@/frontend/components/portal/design/StudentFeatherCard"
import type { StudentFeatherTone } from "@/frontend/components/portal/design/StudentFeatherCard"

export interface ActivityFeedProps {
  activities: ActivityItem[]
  isLoading?: boolean
  className?: string
}

const TONE_BY_TYPE: Record<ActivityItem["type"], StudentFeatherTone> = {
  attestation: "blue",
  chat: "violet",
  document: "amber",
  calendar: "emerald",
}

export const ActivityFeed = memo(function ActivityFeed({
  activities,
  isLoading = false,
  className,
}: ActivityFeedProps) {
  if (isLoading) {
    return (
      <div className={cn("flex flex-col gap-[18px]", className)}>
        {[...Array(3)].map((_, i) => (
          <div
            key={i}
            className="portal-feather-card portal-card-split-layout admin-kpi-card-blue h-[5rem] animate-pulse"
          />
        ))}
      </div>
    )
  }

  if (activities.length === 0) {
    return (
      <StudentFeatherCard tone="blue" className={className}>
        <EmptyListState
          title="Aucune activité récente"
          description="Vos activités récentes apparaîtront ici"
        />
      </StudentFeatherCard>
    )
  }

  const formatTime = (date: Date) => {
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(minutes / 60)
    const days = Math.floor(hours / 24)

    if (minutes < 1) return "À l'instant"
    if (minutes < 60) return `Il y a ${minutes} min`
    if (hours < 24) return `Il y a ${hours}h`
    if (days < 7) return `Il y a ${days}j`
    return date.toLocaleDateString("fr-FR")
  }

  return (
    <div className={cn("flex flex-col gap-[18px]", className)}>
      {activities.map((activity, index) => (
        <motion.div
          key={activity.id}
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: index * 0.08, duration: 0.3 }}
        >
          <StudentFeatherCard tone={TONE_BY_TYPE[activity.type] ?? "blue"}>
            <div className="flex items-start gap-4">
              <span className="shrink-0 text-2xl" role="img" aria-label={activity.type}>
                {activity.icon}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-900">{activity.title}</p>
                <p className="mt-0.5 text-sm text-slate-600">{activity.description}</p>
                <p className="mt-1 text-xs text-slate-500">{formatTime(activity.timestamp)}</p>
              </div>
            </div>
          </StudentFeatherCard>
        </motion.div>
      ))}
    </div>
  )
})
