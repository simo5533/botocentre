"use client"

import { cn } from "@/lib/utils"

type StatusBadgeProps = {
  children: React.ReactNode
  tone?: "info" | "success" | "warning" | "danger"
  className?: string
  /** Masquer le point de statut */
  hideDot?: boolean
}

export function StatusBadge({
  children,
  tone = "info",
  className,
  hideDot = false,
}: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "bs-status-badge",
        `bs-status-badge--${tone}`,
        hideDot && "before:hidden",
        className,
      )}
    >
      {children}
    </span>
  )
}
