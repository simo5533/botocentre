"use client"

import Image from "next/image"
import { useState } from "react"
import { REEL_FALLBACKS } from "@/lib/reel-botoschool/assets"

type ReelAssetImageProps = {
  src: string
  fallback?: string
  alt: string
  width: number
  height: number
  className?: string
}

/** Image asset vidéo avec fallback automatique */
export function ReelAssetImage({
  src,
  fallback = REEL_FALLBACKS.dashboardDeco,
  alt,
  width,
  height,
  className = "",
}: ReelAssetImageProps) {
  const [err, setErr] = useState(false)
  return (
    <Image
      src={err ? fallback : src}
      alt={alt}
      width={width}
      height={height}
      unoptimized
      className={className}
      onError={() => setErr(true)}
    />
  )
}

/** Mock UI premium quand capture absente */
export function ReelUiMockup({
  title,
  variant = "dashboard",
  className = "",
}: {
  title: string
  variant?: "dashboard" | "parent" | "teacher" | "student" | "transport" | "schedule"
  className?: string
}) {
  const accents: Record<string, string> = {
    dashboard: "from-[#1D6FFF]/30 to-cyan-400/20",
    parent: "from-emerald-400/25 to-cyan-400/15",
    teacher: "from-violet-400/25 to-blue-400/15",
    student: "from-amber-400/25 to-cyan-400/15",
    transport: "from-orange-400/25 to-cyan-400/20",
    schedule: "from-rose-400/20 to-blue-400/15",
  }

  return (
    <div className={`overflow-hidden rounded-xl bg-gradient-to-br ${accents[variant]} p-3 ${className}`}>
      <div className="mb-2 flex items-center gap-2">
        <div className="h-2 w-2 rounded-full bg-red-400/80" />
        <div className="h-2 w-2 rounded-full bg-amber-400/80" />
        <div className="h-2 w-2 rounded-full bg-emerald-400/80" />
        <span className="ml-1 text-[11px] font-semibold text-[#0B3A67]/80">{title}</span>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-6 rounded-md bg-white/70" style={{ opacity: 0.5 + (i % 3) * 0.15 }} />
        ))}
      </div>
      {variant === "transport" ? (
        <div className="relative mt-2 h-14 rounded-lg bg-[#0B3A67]/20">
          <div className="absolute left-[20%] top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-cyan-400 shadow-[0_0_8px_#38BDF8]" />
          <div className="absolute left-[55%] top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-[#1D6FFF]" />
        </div>
      ) : null}
    </div>
  )
}
