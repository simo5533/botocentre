"use client"

import { motionText } from "@/lib/motion-botoschool/theme"
import { cn } from "@/lib/utils"
import type { ReactNode } from "react"

type SceneHeadlineProps = {
  title: string
  subtitle?: string
  className?: string
  align?: "center" | "left"
}

/** Titres principaux — lisibles sur fond enveloppe */
export function SceneHeadline({ title, subtitle, className, align = "center" }: SceneHeadlineProps) {
  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-x-0 top-16 z-30 px-16",
        align === "center" ? "text-center" : "text-left",
        className,
      )}
    >
      <h2 className={cn("text-[52px] font-bold leading-tight tracking-tight", motionText.title)}>
        {title}
      </h2>
      {subtitle ? (
        <p className={cn("mt-4 text-[28px] font-medium leading-snug", motionText.subtitle)}>{subtitle}</p>
      ) : null}
    </div>
  )
}

type SceneOverlayProps = {
  children: ReactNode
  className?: string
}

export function SceneOverlay({ children, className }: SceneOverlayProps) {
  return (
    <div className={cn("absolute inset-0 flex items-center justify-center", className)}>
      {children}
    </div>
  )
}
