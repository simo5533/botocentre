"use client"

import Link from "next/link"
import { X } from "lucide-react"
import { PortalBrandLogo } from "@/frontend/components/portal/PortalBrandLogo"
import { cn } from "@/lib/utils"

type Props = {
  onClose: () => void
  logoHref?: string
  className?: string
}

export function StudentServicesDrawerHeader({ onClose, logoHref = "/dashboard", className }: Props) {
  return (
    <div className={cn("portal-lateral-menu-header portal-lateral-menu-header-logo", className)}>
      <Link href={logoHref} className="portal-lateral-menu-header-brand min-w-0 flex-1" aria-label="BoTo School">
        <PortalBrandLogo className="w-full max-w-full object-contain object-left" priority />
      </Link>
      <button
        type="button"
        onClick={onClose}
        className="touch-target shrink-0 rounded-lg bg-white/80 p-1.5 text-slate-800 shadow-sm hover:bg-white"
        aria-label="Fermer le menu"
      >
        <X className="h-5 w-5" />
      </button>
    </div>
  )
}
