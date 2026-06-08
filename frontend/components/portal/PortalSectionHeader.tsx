"use client"

import type { LucideIcon } from "lucide-react"
import { PageHeader } from "@/frontend/components/admin-ui/PageHeader"
import type { ServiceActionCardProps } from "@/frontend/components/admin-ui/ServiceActionCard"
import { cn } from "@/lib/utils"

type PortalSectionHeaderProps = {
  icon: LucideIcon
  title: string
  description?: string
  action?: React.ReactNode
  actionCard?: Omit<ServiceActionCardProps, "index">
  className?: string
}

/** En-tête de section étudiant — même style que l’admin (titre + bannière bleue dégradée). */
export function PortalSectionHeader({
  icon: Icon,
  title,
  description,
  action,
  actionCard,
  className,
}: PortalSectionHeaderProps) {
  const cards: ServiceActionCardProps[] | undefined = actionCard
    ? [{ ...actionCard, variant: actionCard.variant ?? "primary", icon: actionCard.icon ?? Icon }]
    : undefined

  return (
    <PageHeader
      className={cn(className)}
      title={
        <span className="flex items-start gap-3">
          <span className="portal-section-leading-icon shrink-0" aria-hidden>
            <Icon className="h-6 w-6 text-blue-600" strokeWidth={2} />
          </span>
          <span className="min-w-0">{title}</span>
        </span>
      }
      subtitle={description}
      actionCards={cards}
      actions={!cards?.length ? action : undefined}
    />
  )
}
