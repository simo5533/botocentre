/**
 * KPI Card — maquette « Tableau de bord IA » (bande colorée + fond plume/constellation + chevron)
 */

"use client"

import { motion } from "framer-motion"
import { ChevronRight, Clock, FileText, LucideIcon, Users } from "lucide-react"
import { KPICardDecor } from "@/frontend/components/admin-v2/KPICardDecor"
import { cn } from "@/lib/utils"

export type KPICardVariant = "blue" | "purple" | "orange"

const VARIANT_STYLES: Record<
  KPICardVariant,
  { stripe: string; iconBg: string; iconColor: string; defaultIcon: LucideIcon; card: string }
> = {
  blue: {
    stripe: "bg-blue-600",
    iconBg: "bg-blue-50",
    iconColor: "text-blue-600",
    defaultIcon: Users,
    card: "admin-kpi-card-blue",
  },
  purple: {
    stripe: "bg-violet-600",
    iconBg: "bg-violet-50",
    iconColor: "text-violet-600",
    defaultIcon: FileText,
    card: "admin-kpi-card-purple",
  },
  orange: {
    stripe: "bg-orange-500",
    iconBg: "bg-orange-50",
    iconColor: "text-orange-500",
    defaultIcon: Clock,
    card: "admin-kpi-card-orange",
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
      <KPICardDecor variant={variant} />

      <span className={cn("admin-kpi-stripe relative z-10", styles.stripe)} aria-hidden />

      <div className={cn("admin-kpi-icon-box relative z-10", styles.iconBg)}>
        <Icon className={cn("h-5 w-5 sm:h-6 sm:w-6", styles.iconColor)} strokeWidth={2} />
      </div>

      <div className="relative z-10 min-w-0 flex-1 py-0.5">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <p className="mt-0.5 text-3xl font-bold tracking-tight sm:text-[2rem] admin-kpi-value">{value}</p>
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

      <span className="admin-kpi-chevron relative z-10" aria-hidden>
        <ChevronRight className="h-4 w-4" />
      </span>
    </>
  )

  const cardClass = cn(
    "admin-kpi-card-v2",
    styles.card,
    interactive && "admin-kpi-card-interactive",
    className
  )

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
