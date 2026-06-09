"use client"

import { X } from "lucide-react"
import { cn } from "@/lib/utils"

type Props = {
  onClose: () => void
  className?: string
}

/** Bandeau « Services » du tiroir mobile — photo enveloppe pleine largeur */
export function StudentServicesDrawerHeader({ onClose, className }: Props) {
  return (
    <div className={cn("portal-services-drawer-header relative shrink-0", className)}>
      <div className="relative z-10 flex items-center justify-between px-4 py-3.5">
        <p className="text-sm font-semibold text-white drop-shadow-sm">Services</p>
        <button
          type="button"
          onClick={onClose}
          className="touch-target rounded-lg bg-white/90 p-1.5 text-slate-800 shadow-sm hover:bg-white"
          aria-label="Fermer le menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
    </div>
  )
}
