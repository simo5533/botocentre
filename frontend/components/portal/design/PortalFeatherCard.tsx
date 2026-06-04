"use client"

import type { ComponentPropsWithoutRef } from "react"
import { AI_FEATHER_CLASS, KPI_FEATHER_CLASS, SERVICE_FEATHER_CLASS } from "@/lib/portal-feather"
import type { KpiFeatherVariant, ServiceFeatherTone } from "@/lib/portal-feather"
import { cn } from "@/lib/utils"

export type PortalFeatherCardVariant = "horizontal" | "vertical" | "ai" | "flat"

export type PortalFeatherCardProps = ComponentPropsWithoutRef<"div"> & {
  variant?: PortalFeatherCardVariant
  kpiTone?: KpiFeatherVariant
  serviceTone?: ServiceFeatherTone
  noFeather?: boolean
}

/**
 * Carte portail — style FAQ (plume horizontale à droite sur le conteneur).
 */
export function PortalFeatherCard({
  children,
  className,
  variant = "horizontal",
  kpiTone,
  serviceTone,
  noFeather = false,
  ...props
}: PortalFeatherCardProps) {
  const toneClass = noFeather
    ? "portal-feather-card-no-feather"
    : variant === "ai"
      ? AI_FEATHER_CLASS
      : kpiTone
        ? KPI_FEATHER_CLASS[kpiTone]
        : serviceTone
          ? SERVICE_FEATHER_CLASS[serviceTone]
          : variant === "vertical"
            ? SERVICE_FEATHER_CLASS.blue
            : KPI_FEATHER_CLASS.blue

  return (
    <div
      className={cn(
        "portal-feather-card",
        toneClass,
        variant === "flat" && "portal-feather-card-flat",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}
