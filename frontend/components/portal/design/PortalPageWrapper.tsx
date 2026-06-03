"use client"

import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

type PortalPageWrapperProps = {
  children: ReactNode
  className?: string
  id?: string
}

/** Conteneur page portail — espacements mobile-first cohérents */
export function PortalPageWrapper({
  children,
  className,
  id = "main-content",
}: PortalPageWrapperProps) {
  return (
    <div id={id} className={cn("portal-page-wrapper", className)}>
      {children}
    </div>
  )
}
