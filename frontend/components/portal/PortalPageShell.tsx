"use client"

import { PageEnter } from "@/frontend/components/motion/PageEnter"
import { cn } from "@/lib/utils"

/** Fond digital BotoSchool — le visuel plume global vient de PortalThemeBackground (layout racine). */
export function PortalPageShell({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("portal-shell-bg relative min-h-dvh", className)}>
      <PageEnter className="relative z-10">{children}</PageEnter>
    </div>
  )
}
