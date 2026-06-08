"use client"

import type { LucideIcon } from "lucide-react"
import { ChevronRight } from "lucide-react"
import { PortalCardFeatherPanel } from "@/frontend/components/portal/design/PortalCardFeatherPanel"
import { Card } from "@/frontend/components/ui/card"
import type { ServiceFeatherTone } from "@/lib/portal-feather"
import { cn } from "@/lib/utils"

const TONE_STRIPE: Record<ServiceFeatherTone, string> = {
  blue: "bg-blue-600",
  amber: "bg-amber-500",
  rose: "bg-rose-500",
  violet: "bg-violet-600",
  emerald: "bg-emerald-600",
}

const TONE_ICON: Record<ServiceFeatherTone, string> = {
  blue: "bg-blue-100 text-blue-600 group-hover:bg-blue-200/80",
  amber: "bg-amber-100 text-amber-600 group-hover:bg-amber-200/80",
  rose: "bg-rose-100 text-rose-600 group-hover:bg-rose-200/80",
  violet: "bg-violet-100 text-violet-700 group-hover:bg-violet-200/80",
  emerald: "bg-emerald-100 text-emerald-600 group-hover:bg-emerald-200/80",
}

type PortalHorizontalServiceCardProps = {
  tone: ServiceFeatherTone
  icon: LucideIcon
  title: string
  description: string
  className?: string
}

/** Carte service horizontale : barre | icône | texte | bandeau plume + chevron */
export function PortalHorizontalServiceCard({
  tone,
  icon: Icon,
  title,
  description,
  className,
}: PortalHorizontalServiceCardProps) {
  return (
    <Card
      className={cn(
        "portal-feather-card portal-card-split-layout portal-student-split-card portal-service-card group flex h-full w-full min-w-0 cursor-pointer flex-row overflow-hidden border-0 p-0 shadow-none",
        `portal-service-card-tone-${tone}`,
        className,
      )}
    >
      <div className="portal-service-card-body">
        <span className={cn("admin-service-stripe", TONE_STRIPE[tone])} aria-hidden />
        <div className={cn("rounded-xl p-3 transition-colors", TONE_ICON[tone])}>
          <Icon className="h-6 w-6" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="portal-feather-card-title font-semibold">{title}</p>
          <p className="portal-feather-card-text text-sm">{description}</p>
        </div>
      </div>
      <PortalCardFeatherPanel tone={tone} size="service">
        <span className="admin-kpi-chevron arrow-button" aria-hidden>
          <ChevronRight className="h-4 w-4" />
        </span>
      </PortalCardFeatherPanel>
    </Card>
  )
}
