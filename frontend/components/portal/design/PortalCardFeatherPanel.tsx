"use client"

import type { ReactNode } from "react"
import {
  KPI_FEATHER_PANEL_CLASS,
  SERVICE_FEATHER_PANEL_CLASS,
  type KpiFeatherVariant,
  type ServiceFeatherTone,
} from "@/lib/portal-feather"
import { cn } from "@/lib/utils"

export type PortalCardFeatherTone = KpiFeatherVariant | "ai" | ServiceFeatherTone

type PortalCardFeatherPanelProps = {
  tone: PortalCardFeatherTone
  children?: ReactNode
  className?: string
  size?: "kpi" | "ai" | "service"
}

function panelClassForTone(tone: PortalCardFeatherTone): string {
  if (tone === "ai") return KPI_FEATHER_PANEL_CLASS.ai
  if (tone === "blue" || tone === "purple" || tone === "orange" || tone === "green") {
    return KPI_FEATHER_PANEL_CLASS[tone]
  }
  return SERVICE_FEATHER_PANEL_CLASS[tone]
}

/** Zone droite : fond coloré + plume verticale (layout horizontal maquette). */
export function PortalCardFeatherPanel({
  tone,
  children,
  className,
  size = "kpi",
}: PortalCardFeatherPanelProps) {
  return (
    <div
      className={cn(
        "portal-card-feather-panel",
        size === "ai" && "portal-card-feather-panel-ai",
        size === "service" && "portal-card-feather-panel-service",
        size === "kpi" && "portal-card-feather-panel-kpi",
        panelClassForTone(tone),
        className,
      )}
      aria-hidden={!children}
    >
      {children ? <div className="portal-card-feather-panel-actions">{children}</div> : null}
    </div>
  )
}
