"use client"

import { motion } from "framer-motion"
import { ChevronRight, Loader2, LucideIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { PortalCardFeatherPanel } from "@/frontend/components/portal/design/PortalCardFeatherPanel"
import { cn } from "@/lib/utils"

export interface ServiceActionCardProps {
  title: string
  description?: string
  icon: LucideIcon
  onClick?: () => void
  href?: string
  disabled?: boolean
  loading?: boolean
  variant?: "default" | "primary"
  className?: string
  index?: number
}

export function ServiceActionCard({
  title,
  description,
  icon: Icon,
  onClick,
  href,
  disabled,
  loading,
  variant = "default",
  className,
  index = 0,
}: ServiceActionCardProps) {
  const router = useRouter()
  const isPrimary = variant === "primary"
  const interactive = Boolean(onClick || href) && !disabled && !loading

  const handleActivate = () => {
    if (href) router.push(href)
    else onClick?.()
  }

  const cardClass = cn(
    "admin-service-action",
    !isPrimary && "portal-feather-card portal-card-split-layout portal-service-card-tone-blue",
    isPrimary && "admin-service-action-primary portal-feather-card-no-feather flex items-center gap-3 py-3 pl-0 pr-4 sm:pr-5",
    interactive && "admin-service-action-interactive cursor-pointer",
    (disabled || loading) && "pointer-events-none opacity-70",
    className,
  )

  const body = (
    <>
      {!isPrimary && <span className="admin-service-stripe bg-blue-600" aria-hidden />}
      {isPrimary && <span className="admin-service-stripe-primary" aria-hidden />}

      <div
        className={cn(
          "admin-service-icon-box",
          isPrimary ? "admin-service-icon-box-primary" : "bg-blue-50",
        )}
      >
        {loading ? (
          <Loader2 className={cn("h-5 w-5 animate-spin", isPrimary ? "text-white" : "text-blue-600")} />
        ) : (
          <Icon className={cn("h-5 w-5 sm:h-6 sm:w-6", isPrimary ? "text-white" : "text-blue-600")} strokeWidth={2} />
        )}
      </div>

      <div className="min-w-0 flex-1 py-0.5">
        <p className={cn("text-sm font-bold leading-snug sm:text-base", isPrimary ? "text-white" : "text-blue-700")}>
          {title}
        </p>
        {description && (
          <p className={cn("mt-0.5 text-xs leading-snug sm:text-sm", isPrimary ? "text-blue-100" : "text-slate-500")}>
            {description}
          </p>
        )}
      </div>
    </>
  )

  if (isPrimary) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.06, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className={cardClass}
        onClick={interactive ? handleActivate : undefined}
        role={interactive ? "button" : undefined}
        tabIndex={interactive && !disabled ? 0 : undefined}
      >
        {body}
        <ChevronRight className="arrow-button relative z-[2] h-5 w-5 shrink-0 text-white/80" aria-hidden />
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={cardClass}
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
      tabIndex={interactive && !disabled ? 0 : undefined}
    >
      <div className="admin-kpi-card-body">{body}</div>
      <PortalCardFeatherPanel tone="blue" size="kpi">
        <ChevronRight className="arrow-button h-5 w-5 shrink-0 text-slate-400" aria-hidden />
      </PortalCardFeatherPanel>
    </motion.div>
  )
}

export function ServiceActionList({
  items,
  className,
}: {
  items: ServiceActionCardProps[]
  className?: string
}) {
  return (
    <div className={cn("admin-service-actions flex flex-col gap-3", className)}>
      {items.map((item, index) => (
        <ServiceActionCard key={item.title} {...item} index={index} />
      ))}
    </div>
  )
}
