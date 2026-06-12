"use client"

import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

type PortalEnvelopeBannerProps = {
  children?: ReactNode
  className?: string
  /** Variante plus légère pour boutons / barres compactes */
  variant?: "default" | "compact"
}

/** Bannière avec photo enveloppe — accueil et services (parent, prof, admin) */
export function PortalEnvelopeBanner({
  children,
  className,
  variant = "default",
}: PortalEnvelopeBannerProps) {
  return (
    <div
      className={cn(
        "portal-envelope-banner",
        variant === "compact" && "portal-envelope-banner-compact",
        className,
      )}
    >
      {children ? <div className="portal-envelope-banner-content">{children}</div> : null}
    </div>
  )
}
