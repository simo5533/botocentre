"use client"

import type { ComponentPropsWithoutRef, ReactNode } from "react"
import { PortalCardFeatherPanel } from "@/frontend/components/portal/design/PortalCardFeatherPanel"
import {
  KPI_FEATHER_PANEL_CLASS,
  type KpiFeatherVariant,
  type ServiceFeatherTone,
} from "@/lib/portal-feather"
import { cn } from "@/lib/utils"

export type PortalFeatherCardVariant = "horizontal" | "vertical" | "ai" | "flat"

export type PortalFeatherCardProps = ComponentPropsWithoutRef<"div"> & {
  variant?: PortalFeatherCardVariant
  kpiTone?: KpiFeatherVariant
  serviceTone?: ServiceFeatherTone
  noFeather?: boolean
  /** Affiche le bandeau plume à droite (maquette) */
  withFeatherPanel?: boolean
}

/**
 * Conteneur carte — utiliser `portal-card-split-layout` + enfants + panel pour la maquette.
 */
export function PortalFeatherCard({
  children,
  className,
  variant = "horizontal",
  kpiTone,
  serviceTone,
  noFeather = false,
  withFeatherPanel = false,
  ...props
}: PortalFeatherCardProps) {
  const panelTone: KpiFeatherVariant | "ai" | ServiceFeatherTone | null = noFeather
    ? null
    : variant === "ai"
      ? "ai"
      : kpiTone
        ? kpiTone
        : serviceTone
          ? serviceTone
          : variant === "horizontal"
            ? "blue"
            : variant === "vertical"
              ? "blue"
              : null

  const useSplit = withFeatherPanel && panelTone !== null

  return (
    <div
      className={cn(
        "portal-feather-card",
        useSplit && "portal-card-split-layout",
        !useSplit && noFeather && "portal-feather-card-no-feather",
        variant === "flat" && "portal-feather-card-flat",
        className,
      )}
      {...props}
    >
      {useSplit ? (
        <>
          <div className={cn(variant === "ai" ? "admin-ai-card-body" : "admin-kpi-card-body")}>{children}</div>
          <PortalCardFeatherPanel tone={panelTone} />
        </>
      ) : (
        children
      )}
    </div>
  )
}
