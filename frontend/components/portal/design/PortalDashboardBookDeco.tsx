"use client"

import Image from "next/image"
import { PORTAL_COMMUNICATION_BOOK_SRC } from "@/lib/portal-brand"
import { cn } from "@/lib/utils"

type PortalDashboardBookDecoProps = {
  className?: string
  /** Variante sombre (bannière bleue foncée admin) ou claire */
  variant?: "hero-dark" | "hero-light"
}

/** Illustration livre BoToSchool — bannière tableau de bord IA */
export function PortalDashboardBookDeco({
  className,
  variant = "hero-dark",
}: PortalDashboardBookDecoProps) {
  return (
    <div
      className={cn(
        "pointer-events-none absolute z-[1] select-none",
        variant === "hero-dark"
          ? "bottom-0 right-0 h-[min(72%,11rem)] w-[min(46%,10rem)] sm:h-[min(88%,13rem)] sm:w-[min(42%,11rem)]"
          : "bottom-0 right-2 h-[min(68%,10rem)] w-[min(44%,9rem)] sm:right-4 sm:h-[min(80%,11rem)] sm:w-[min(40%,10rem)]",
        className,
      )}
      aria-hidden
    >
      <Image
        src={PORTAL_COMMUNICATION_BOOK_SRC}
        alt=""
        fill
        unoptimized
        className={cn(
          "object-contain object-bottom-right",
          variant === "hero-dark" && "drop-shadow-[0_8px_28px_rgba(0,0,0,0.28)]",
        )}
        sizes="(max-width: 640px) 44vw, 11rem"
      />
    </div>
  )
}
