"use client"

import { cn } from "@/lib/utils"
import type { ReactNode } from "react"

type MotionGlassCardProps = {
  children: ReactNode
  className?: string
  glow?: boolean
}

/** Carte glassmorphism — adaptée au fond enveloppe clair */
export function MotionGlassCard({ children, className, glow = false }: MotionGlassCardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[#2563EB]/15 bg-white/85 text-[#102A43] backdrop-blur-xl",
        "shadow-[0_8px_32px_rgba(11,58,103,0.12)]",
        glow && "shadow-[0_0_40px_rgba(29,111,255,0.18)] ring-1 ring-[#1D6FFF]/20",
        className,
      )}
    >
      {children}
    </div>
  )
}
