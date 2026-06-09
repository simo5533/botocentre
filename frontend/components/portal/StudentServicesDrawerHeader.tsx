"use client"

import { X } from "lucide-react"
import { cn } from "@/lib/utils"

type Props = {
  onClose: () => void
  className?: string
}

export function StudentServicesDrawerHeader({ onClose, className }: Props) {
  return (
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
  )
}
