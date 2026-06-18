"use client"

import type { ComponentPropsWithoutRef } from "react"
import { PortalCardFeatherPanel } from "@/frontend/components/portal/design/PortalCardFeatherPanel"
import type { KpiFeatherVariant, ServiceFeatherTone } from "@/lib/portal-feather"
import { cn } from "@/lib/utils"

export type PortalFeatherCardVariant = "horizontal" | "vertical" | "ai" | "flat"

export type PortalFeatherCardProps = ComponentPropsWithoutRef<"div"> & {
  variant?: PortalFeatherCardVariant
  kpiTone?: KpiFeatherVariant
  serviceTone?: ServiceFeatherTone
  noFeather?: boolean
  /** Bandeau plume à droite (layout horizontal maquette) */
  withFeatherPanel?: boolean
}

export function PortalFeatherCard({
  children,
  className,
  variant = "horizontal",
  kpiTone,
  serviceTone,
  noFeather = false,
  withFeatherPanel = true,
  ...props
}: PortalFeatherCardProps) {
  const tone =
    variant === "ai"
      ? ("ai" as const)
      : kpiTone
        ? kpiTone
        : serviceTone
          ? serviceTone
          : variant === "vertical"
            ? ("blue" as const)
            : ("purple" as const)

  const panelSize = variant === "ai" ? "ai" : variant === "vertical" ? "service" : "kpi"

  const fullFeatherClass =
    variant === "ai"
      ? "admin-ai-card-split"
      : kpiTone === "blue"
        ? "admin-kpi-card-blue"
        : kpiTone === "purple"
          ? "admin-kpi-card-purple"
          : kpiTone === "orange"
            ? "admin-kpi-card-orange"
            : kpiTone === "green"
              ? "admin-kpi-card-green"
              : serviceTone
              ? `portal-service-card-tone-${serviceTone}`
              : "admin-kpi-card-purple"

  if (noFeather || !withFeatherPanel) {
    return (
      <div className={cn("portal-feather-card portal-feather-card-no-feather", className)} {...props}>
        {children}
      </div>
    )
  }

  return (
    <div className={cn("portal-feather-card portal-card-split-layout", fullFeatherClass, className)} {...props}>
      <div className="admin-kpi-card-body min-w-0 flex-1">{children}</div>
      <PortalCardFeatherPanel tone={tone} size={panelSize} />
    </div>
  )
}
