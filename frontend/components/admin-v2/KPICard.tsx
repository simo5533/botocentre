/**
 * KPI Card — layout horizontal maquette : contenu à gauche, bandeau plume à droite
 */

"use client"

import { motion } from "framer-motion"
import { ChevronRight, Clock, FileText, LucideIcon, Users, Wallet } from "lucide-react"
import { useRouter } from "next/navigation"
import { PortalCardFeatherPanel } from "@/frontend/components/portal/design/PortalCardFeatherPanel"
import { AnimatedCounter } from "@/frontend/components/premium/AnimatedCounter"
import { cn } from "@/lib/utils"

export type KPICardVariant = "blue" | "purple" | "orange" | "green"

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
  green: {
    stripe: "bg-emerald-600",
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-600",
    defaultIcon: Wallet,
    card: "admin-kpi-card-green",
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
  /** Deux compteurs (ex. payés / non payés) — remplace l’affichage `value` unique */
  splitStats?: {
    paid: number
    unpaid: number
    paidLabel?: string
    unpaidLabel?: string
  }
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
  splitStats,
  href,
  onClick,
  className,
  index = 0,
}: KPICardProps) {
  const router = useRouter()
  const styles = VARIANT_STYLES[variant]
  const Icon = icon ?? styles.defaultIcon
  const interactive = Boolean(href || onClick)

  const handleActivate = () => {
    if (href) router.push(href)
    else onClick?.()
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: index * 0.07, duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "portal-feather-card portal-card-split-layout admin-kpi-card-v2",
        styles.card,
        interactive && "admin-kpi-card-interactive bs-press cursor-pointer",
        className,
      )}
      onClick={interactive ? handleActivate : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                handleActivate()
              }
            }
          : undefined
      }
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
    >
      <div className="admin-kpi-card-body">
        <span className={cn("admin-kpi-stripe", styles.stripe)} aria-hidden />

        <div className={cn("admin-kpi-icon-box", styles.iconBg)}>
          <Icon className={cn("h-5 w-5 sm:h-6 sm:w-6", styles.iconColor)} strokeWidth={2} />
        </div>

        <div className="min-w-0 flex-1 py-0.5">
          <p className="text-sm font-medium text-slate-500">{title}</p>
          {splitStats ? (
            <div className="mt-1 flex flex-wrap items-end gap-x-5 gap-y-1">
              <div>
                <span className="text-3xl font-bold tracking-tight text-emerald-600 sm:text-[2rem]">
                  <AnimatedCounter value={splitStats.paid} />
                </span>
                <span className="ml-1.5 text-xs font-medium text-emerald-700">
                  {splitStats.paidLabel ?? "payés"}
                </span>
              </div>
              <div>
                <span className="text-3xl font-bold tracking-tight text-red-600 sm:text-[2rem]">
                  <AnimatedCounter value={splitStats.unpaid} />
                </span>
                <span className="ml-1.5 text-xs font-medium text-red-700">
                  {splitStats.unpaidLabel ?? "non payés"}
                </span>
              </div>
            </div>
          ) : (
            <p className="admin-kpi-value mt-0.5 text-3xl font-bold tracking-tight sm:text-[2rem]">
              {typeof value === "number" ? <AnimatedCounter value={value} /> : value}
            </p>
          )}
          {change && (
            <p className="mt-0.5 text-xs text-slate-500">
              <span className="font-semibold text-slate-600">{change.value}%</span> {change.label}
            </p>
          )}
          {description && !change && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
          {statusLabel && (
            <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <span className="admin-status-dot bg-orange-500" aria-hidden />
              {statusLabel}
            </p>
          )}
        </div>
      </div>

      <PortalCardFeatherPanel tone={variant}>
        {interactive ? (
          <span className="admin-kpi-chevron arrow-button" aria-hidden>
            <ChevronRight className="h-4 w-4" />
          </span>
        ) : null}
      </PortalCardFeatherPanel>
    </motion.div>
  )
}
