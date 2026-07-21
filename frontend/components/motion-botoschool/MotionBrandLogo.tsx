"use client"

import { PORTAL_HEADER_LOGO_SRC, PORTAL_MOBILE_TAGLINE, PORTAL_SIDEBAR_LOGO_SRC } from "@/lib/portal-brand"
import { cn } from "@/lib/utils"
import Image from "next/image"

type MotionBrandLogoProps = {
  /** intro = fond sombre, logo header | cta = carte blanche, logo complet */
  variant?: "intro" | "cta"
  className?: string
  priority?: boolean
}

/**
 * Logo BotoSchool structuré pour la vidéo motion —
 * évite la duplication texte + logo mal cadré en fin de vidéo.
 */
export function MotionBrandLogo({ variant = "intro", className, priority = false }: MotionBrandLogoProps) {
  if (variant === "cta") {
    return (
      <div className={cn("flex flex-col items-center gap-5", className)}>
        <div className="rounded-3xl border border-white/40 bg-white px-16 py-12 shadow-[0_16px_56px_rgba(0,0,0,0.35)]">
          <Image
            src={PORTAL_SIDEBAR_LOGO_SRC}
            alt="BotoSchool — Le cerveau digital de votre établissement"
            width={946}
            height={321}
            priority={priority}
            unoptimized
            className="mx-auto block h-auto w-[540px] max-w-full object-contain object-center"
          />
        </div>
        <p className="text-[22px] font-medium tracking-wide text-[#0B3A67]/80">{PORTAL_MOBILE_TAGLINE}</p>
      </div>
    )
  }

  return (
    <Image
      src={PORTAL_HEADER_LOGO_SRC}
      alt="BotoSchool"
      width={520}
      height={176}
      priority={priority}
      unoptimized
      className={cn(
        "mx-auto block h-auto w-[440px] max-w-full object-contain object-center",
        "drop-shadow-[0_8px_32px_rgba(29,111,255,0.35)]",
        className,
      )}
    />
  )
}
