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
    <>
      <div className={cn("portal-lateral-menu-header", className)}>
        <p className="text-sm font-semibold text-[#102A43]">Services</p>
        <button
          type="button"
          onClick={onClose}
          className="touch-target rounded-lg bg-white/80 p-1.5 text-slate-800 shadow-sm hover:bg-white"
          aria-label="Fermer le menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="portal-lateral-menu-logo">
        <Link href={logoHref} className="block w-full" aria-label="BoTo School">
          <PortalBrandLogo className="w-full max-w-full object-contain object-left" priority />
        </Link>
      </div>
    </>
  )
}
