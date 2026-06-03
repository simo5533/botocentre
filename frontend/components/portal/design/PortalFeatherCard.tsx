"use client"

import type { ComponentPropsWithoutRef } from "react"
import { cn } from "@/lib/utils"

export type PortalFeatherCardProps = ComponentPropsWithoutRef<"div"> & {
  /** Variante stats KPI (bande colorée conservée) */
  variant?: "default" | "stats" | "flat"
  /** Désactive la plume (rare) */
  noFeather?: boolean
}

/**
 * Carte portail avec plume horizontale — appliquée automatiquement sur tout le portail connecté.
 */
export function PortalFeatherCard({
  children,
  className,
  variant = "default",
  noFeather = false,
  ...props
}: PortalFeatherCardProps) {
  return (
    <div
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
    </div>
  )
}
