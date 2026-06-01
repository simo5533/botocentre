"use client"

import { AdminContentFeatherBg } from "@/frontend/components/admin-v2/AdminFeatherDecor"
import { cn } from "@/lib/utils"

/** Fond digital BoToSchool (plume + dégradé) pour tout le portail. */
export function PortalPageShell({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("portal-shell-bg relative min-h-dvh", className)}>
      <AdminContentFeatherBg />
      <div className="relative z-10">{children}</div>
    </div>
  )
}
