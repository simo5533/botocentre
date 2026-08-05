"use client"

import type { HTMLAttributes, ReactNode } from "react"
import { cn } from "@/lib/utils"

type GlassPanelProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode
  /** Intensité du verre */
  intensity?: "soft" | "strong"
  as?: "div" | "aside" | "section" | "header"
}

/**
 * Panneau glassmorphism BotoSchool — headers, drawers, popovers.
 * Fallback opaque via CSS `@supports not (backdrop-filter)`.
 */
export function GlassPanel({
  children,
  className,
  intensity = "soft",
  as: Comp = "div",
  ...props
}: GlassPanelProps) {
  return (
    <Comp
      className={cn(
        "bs-glass rounded-[var(--bs-radius-card)]",
        intensity === "strong" && "bs-depth-3",
        className,
      )}
      {...props}
    >
      {children}
    </Comp>
  )
}
