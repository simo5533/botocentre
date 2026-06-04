"use client"

import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import {
  KPI_FEATHER_PANEL_CLASS,
  SERVICE_FEATHER_PANEL_CLASS,
  type KpiFeatherVariant,
  type ServiceFeatherTone,
} from "@/lib/portal-feather"

export type PortalCardFeatherTone = KpiFeatherVariant | "ai" | ServiceFeatherTone

type PortalCardFeatherPanelProps = {
  tone: PortalCardFeatherTone
  children?: ReactNode
  className?: string
}

function panelClassForTone(tone: PortalCardFeatherTone): string {
  if (tone === "ai") return KPI_FEATHER_PANEL_CLASS.ai
  if (tone === "blue" || tone === "purple" || tone === "orange") {
    return KPI_FEATHER_PANEL_CLASS[tone]
  }
  return SERVICE_FEATHER_PANEL_CLASS[tone]
}

/**
 * Bandeau droit coloré + plume verticale (maquette dashboard admin).
 */
export function PortalCardFeatherPanel({ tone, children, className }: PortalCardFeatherPanelProps) {
  const panelClass = panelClassForTone(tone)

  return (
    <div
      className={cn(
        "portal-card-feather-panel",
        tone === "ai" ? "portal-card-feather-panel-ai" : "portal-card-feather-panel-kpi",
        panelClass,
        className,
      )}
      aria-hidden={!children}
    >
      {children ? <div className="portal-card-feather-panel-actions">{children}</div> : null}
    </div>
  )
}
