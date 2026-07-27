"use client"

import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

type PortalPageWrapperProps = {
  children: ReactNode
  className?: string
  id?: string
  /** Marqueur non visuel — zones protégées (bannières / dashboards IA). */
  "data-visual-lock"?: "banner" | "background" | "ai-dashboard"
}

/** Conteneur page portail — espacements mobile-first cohérents */
export function PortalPageWrapper({
  children,
  className,
  id = "main-content",
  "data-visual-lock": visualLock,
}: PortalPageWrapperProps) {
  return (
    <div
      id={id}
      data-visual-lock={visualLock}
      className={cn("portal-page-wrapper", className)}
    >
      {children}
    </div>
  )
}
