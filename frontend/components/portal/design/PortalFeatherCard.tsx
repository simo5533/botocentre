"use client"

import type { ElementType, ReactNode } from "react"
import { cn } from "@/lib/utils"

export type PortalFeatherCardProps = {
  children: ReactNode
  className?: string
  as?: ElementType
  /** Variante stats KPI (bande colorée conservée) */
  variant?: "default" | "stats" | "flat"
  /** Désactive la plume (rare) */
  noFeather?: boolean
} & React.HTMLAttributes<HTMLElement>

/**
 * Carte portail avec plume horizontale — appliquée automatiquement sur tout le portail connecté.
 */
export function PortalFeatherCard({
  children,
  className,
  as: Component = "div",
  variant = "default",
  noFeather = false,
  ...props
}: PortalFeatherCardProps) {
  return (
    <Component
      className={cn(
        "portal-feather-card",
        variant === "stats" && "portal-feather-card-stats",
        variant === "flat" && "portal-feather-card-flat",
        noFeather && "portal-feather-card-no-feather",
        className,
      )}
      {...props}
    >
      {children}
    </Component>
  )
}
