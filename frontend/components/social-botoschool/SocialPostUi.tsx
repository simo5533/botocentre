"use client"

import { cn } from "@/lib/utils"
import type { ReactNode } from "react"

type SocialGlassProps = {
  children: ReactNode
  className?: string
  glow?: boolean
  dark?: boolean
}

export function SocialGlass({ children, className, glow, dark }: SocialGlassProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border backdrop-blur-xl",
        dark
          ? "border-white/15 bg-white/10 text-white shadow-[0_8px_32px_rgba(0,0,0,0.25)]"
          : "border-[#2563EB]/15 bg-white/90 text-[#102A43] shadow-[0_8px_28px_rgba(11,58,103,0.12)]",
        glow && "ring-1 ring-[#1D6FFF]/30 shadow-[0_0_32px_rgba(29,111,255,0.2)]",
        className,
      )}
    >
      {children}
    </div>
  )
}

type SocialPostHeaderProps = {
  headline: string
  subheadline: string
  dark?: boolean
  compact?: boolean
}

export function SocialPostHeader({ headline, subheadline, dark, compact }: SocialPostHeaderProps) {
  return (
    <header className={cn("relative z-20 px-12", compact ? "pt-10" : "pt-14")}>
      <h1
        className={cn(
          "font-bold leading-[1.12] tracking-tight",
          compact ? "text-[42px]" : "text-[48px]",
          dark ? "text-white" : "text-[#102A43]",
        )}
      >
        {headline}
      </h1>
      <p
        className={cn(
          "mt-4 max-w-[920px] font-medium leading-snug",
          compact ? "text-[22px]" : "text-[24px]",
          dark ? "text-cyan-100/85" : "text-[#0B3A67]/85",
        )}
      >
        {subheadline}
      </p>
    </header>
  )
}

type SocialPostCtaProps = {
  label: string
  dark?: boolean
  primary?: boolean
}

export function SocialPostCta({ label, dark, primary }: SocialPostCtaProps) {
  if (primary) {
    return (
      <div className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#1D6FFF] to-[#2563EB] px-10 py-4 text-[24px] font-bold text-white shadow-[0_8px_28px_rgba(29,111,255,0.4)]">
        {label}
      </div>
    )
  }
  return (
    <p
      className={cn(
        "text-[20px] font-semibold",
        dark ? "text-cyan-200/90" : "text-[#2563EB]",
      )}
    >
      {label}
    </p>
  )
}

type SocialPostBgProps = {
  variant: "night" | "envelope" | "gradient-ia"
  children: ReactNode
}

/** Fonds premium réutilisables */
export function SocialPostBg({ variant, children }: SocialPostBgProps) {
  const isDark = variant === "night" || variant === "gradient-ia"
  const bg =
    variant === "night"
      ? "linear-gradient(160deg, #020918 0%, #082B50 40%, #0B3A67 70%, #041428 100%)"
      : variant === "gradient-ia"
        ? "radial-gradient(ellipse 70% 50% at 50% 30%, rgba(29,111,255,0.25) 0%, transparent 60%), linear-gradient(160deg, #020918 0%, #082B50 50%, #0B3A67 100%)"
        : undefined

  return (
    <div className="relative h-full w-full overflow-hidden" style={bg ? { background: bg } : undefined}>
      {variant === "envelope" && (
        <>
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: "url(/images/botoschool-hero-envelope-bg.png)" }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-white/85 via-[#f4f8ff]/80 to-[#eaf4ff]/75" />
        </>
      )}
      {children}
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-10 flex items-center justify-between px-10 py-5">
        <span className={cn("text-[15px] font-semibold tracking-wide", isDark ? "text-cyan-300/70" : "text-[#1D6FFF]/80")}>
          BotoSchool
        </span>
        <span className={cn("text-[13px]", isDark ? "text-white/40" : "text-[#64748B]")}>
          Écoles privées · Maroc
        </span>
      </div>
    </div>
  )
}
