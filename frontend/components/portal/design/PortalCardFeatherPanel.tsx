"use client"

import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import type { PortalCardFeatherTone } from "@/lib/portal-feather"

type PortalCardFeatherPanelProps = {
  tone: PortalCardFeatherTone
  children?: ReactNode
  className?: string
}

/**
 * @deprecated Les cards utilisent `.portal-feather-card` (plume horizontale FAQ). Ce composant ne rend plus de bandeau latéral.
 */
export function PortalCardFeatherPanel({ children, className }: PortalCardFeatherPanelProps) {
  if (!children) return null
  return <div className={cn("relative z-[2]", className)}>{children}</div>
}

export type { PortalCardFeatherTone } from "@/lib/portal-feather"
