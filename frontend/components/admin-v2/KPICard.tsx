/**
 * KPI Card — maquette « Tableau de bord IA » (bande colorée + icône + chevron)
 */

"use client"

import { motion } from "framer-motion"
import { ChevronRight, Clock, FileText, LucideIcon, Users } from "lucide-react"
import { cn } from "@/lib/utils"

export type KPICardVariant = "blue" | "purple" | "orange"

const VARIANT_STYLES: Record<
  KPICardVariant,
  { stripe: string; iconBg: string; iconColor: string; defaultIcon: LucideIcon }
> = {
  blue: {
    stripe: "bg-blue-600",
    iconBg: "bg-blue-50",
    iconColor: "text-blue-600",
    defaultIcon: Users,
  },
  purple: {
    stripe: "bg-violet-600",
    iconBg: "bg-violet-50",
    iconColor: "text-violet-600",
    defaultIcon: FileText,
  },
  orange: {
    stripe: "bg-orange-500",
    iconBg: "bg-orange-50",
    iconColor: "text-orange-500",
    defaultIcon: Clock,
  },
}

interface KPICardProps {
  title: string
  value: string | number
  variant?: KPICardVariant
  icon?: LucideIcon
  description?: string
  change?: {
    value: number
    label: string
  }
  statusLabel?: string
  href?: string
  onClick?: () => void
  className?: string
  index?: number
}

export function KPICard({
  title,
  value,
  variant = "blue",
  icon,
  description,
  change,
  statusLabel,
  href,
  onClick,
  className,
  index = 0,
}: KPICardProps) {
  const styles = VARIANT_STYLES[variant]
  const Icon = icon ?? styles.defaultIcon
  const interactive = Boolean(href || onClick)

  const inner = (
    <>
      <span className={cn("admin-kpi-stripe", styles.stripe)} aria-hidden />

      <div className={cn("admin-kpi-icon-box", styles.iconBg)}>
        <Icon className={cn("h-5 w-5 sm:h-6 sm:w-6", styles.iconColor)} strokeWidth={2} />
      </div>

      <div className="min-w-0 flex-1 py-0.5">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <p className="mt-0.5 text-3xl font-bold tracking-tight text-blue-700 sm:text-[2rem]">{value}</p>
        {change && (
          <p className="mt-0.5 text-xs text-slate-500">
            <span className="font-semibold text-slate-600">{change.value}%</span> {change.label}
          </p>
        )}
        {description && !change && (
          <p className="mt-0.5 text-xs text-slate-500">{description}</p>
        )}
        {statusLabel && (
          <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <span className="admin-status-dot bg-orange-500" aria-hidden />
            {statusLabel}
          </p>
        )}
      </div>

      <ChevronRight className="h-5 w-5 shrink-0 text-slate-300" aria-hidden />
    </>
  )

  const cardClass = cn("admin-kpi-card-v2", interactive && "admin-kpi-card-interactive", className)

  if (href) {
    return (
      <motion.a
        href={href}
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.07, duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
        className={cardClass}
      >
        {inner}
      </motion.a>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.07, duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
      className={cardClass}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      {inner}
    </motion.div>
  )
}
