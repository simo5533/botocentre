"use client"

import { cn } from "@/lib/utils"

/** Fond digital BoToSchool — le visuel plume global vient de PortalThemeBackground (layout racine). */
export function PortalPageShell({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("portal-shell-bg relative min-h-dvh", className)}>
      <div className="relative z-10">{children}</div>
    </div>
  )
}
