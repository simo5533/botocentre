"use client"

import type { ComponentPropsWithoutRef } from "react"
import { cn } from "@/lib/utils"

export type PortalFeatherCardVariant = "horizontal" | "vertical" | "ai" | "flat"

export type PortalFeatherCardProps = ComponentPropsWithoutRef<"div"> & {
  variant?: PortalFeatherCardVariant
  /** Désactive la plume (formulaires, chat, etc.) */
  noFeather?: boolean
}

/**
 * Conteneur carte avec fond plume — à utiliser uniquement sur des vraies cards, pas sur boutons.
 */
export function PortalFeatherCard({
  children,
  className,
  variant = "horizontal",
  noFeather = false,
  ...props
}: PortalFeatherCardProps) {
  return (
    <div
      className={cn(
        "portal-feather-card",
        !noFeather && variant === "horizontal" && "portal-feather-card-horizontal",
        !noFeather && variant === "vertical" && "portal-feather-card-vertical",
        !noFeather && variant === "ai" && "portal-feather-card-ai",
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
