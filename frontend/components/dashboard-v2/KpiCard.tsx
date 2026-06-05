/**
 * KPI Card — plume horizontale (aligné admin)
 */

"use client"

import { memo } from "react"
import { Calendar, FileText, FolderOpen, MessageSquare } from "lucide-react"
import { KPICard, type KPICardVariant } from "@/frontend/components/admin-v2/KPICard"
import { cn } from "@/lib/utils"

export interface KpiCardProps {
  label: string
  value: string | number
  change?: number
  icon: string
  trend?: "up" | "down" | "neutral"
  isLoading?: boolean
  className?: string
  index?: number
}

const ICON_BY_EMOJI: Record<string, typeof FileText> = {
  "📄": FileText,
  "💬": MessageSquare,
  "📅": Calendar,
  "📁": FolderOpen,
}

const VARIANTS: KPICardVariant[] = ["blue", "purple", "orange", "blue"]

export const KpiCard = memo(function KpiCard({
  label,
  value,
  change,
  icon,
  trend = "neutral",
  isLoading = false,
  className,
  index = 0,
}: KpiCardProps) {
  if (isLoading) {
    return (
      <div
        className={cn(
          "portal-feather-card portal-card-split-layout admin-kpi-card-blue h-[5.5rem] animate-pulse",
          className,
        )}
      />
    )
  }

  const Icon = ICON_BY_EMOJI[icon] ?? FileText
  const variant = VARIANTS[index % VARIANTS.length]

  return (
    <KPICard
      title={label}
      value={value}
      variant={variant}
      icon={Icon}
      change={
        change !== undefined
          ? {
              value: Math.abs(change),
              label: trend === "up" ? "hausse" : trend === "down" ? "baisse" : "stable",
            }
          : undefined
      }
      className={className}
      index={index}
    />
  )
})
