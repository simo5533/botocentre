"use client"

import type { ComponentPropsWithoutRef } from "react"
import {
  KPI_FEATHER_CLASS,
  SERVICE_FEATHER_CLASS,
  type KpiFeatherVariant,
  type ServiceFeatherTone,
} from "@/lib/portal-feather"
import { cn } from "@/lib/utils"

export type PortalFeatherCardVariant = "horizontal" | "vertical" | "ai" | "flat"

export type PortalFeatherCardProps = ComponentPropsWithoutRef<"div"> & {
  variant?: PortalFeatherCardVariant
  /** Teinte KPI (stats horizontales) */
  kpiTone?: KpiFeatherVariant
  /** Teinte services (cards verticales) */
  serviceTone?: ServiceFeatherTone
  noFeather?: boolean
}

const VARIANT_FEATHER_CLASS: Record<PortalFeatherCardVariant, string | null> = {
  horizontal: KPI_FEATHER_CLASS.blue,
  vertical: SERVICE_FEATHER_CLASS.blue,
  ai: "portal-feather-card-ai",
  flat: null,
}

/**
 * Conteneur carte avec plume dédiée (image + taille par type).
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
  const featherClass = noFeather
    ? "portal-feather-card-no-feather"
    : variant === "ai"
      ? "portal-feather-card-ai"
      : kpiTone
        ? KPI_FEATHER_CLASS[kpiTone]
        : serviceTone
          ? SERVICE_FEATHER_CLASS[serviceTone]
          : VARIANT_FEATHER_CLASS[variant]

  return (
    <div
      className={cn(
        "portal-feather-card",
        featherClass,
        variant === "flat" && "portal-feather-card-flat",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}
