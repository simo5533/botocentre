"use client"

import Image from "next/image"
import { PORTAL_HEADER_LOGO_SRC } from "@/lib/portal-brand"
import { cn } from "@/lib/utils"

type PortalBrandLogoProps = {
  className?: string
  priority?: boolean
  alt?: string
}

/** Logo BotoSchool (icône) — header, login, sidebars, tous les comptes. */
export function PortalBrandLogo({
  className,
  priority = false,
  alt = "BotoSchool",
}: PortalBrandLogoProps) {
  return (
    <Image
      src={PORTAL_HEADER_LOGO_SRC}
      alt={alt}
      width={2164}
      height={2360}
      priority={priority}
      sizes="(max-width: 640px) 112px, 160px"
      className={cn("logo-header shrink-0 bg-transparent object-contain object-center", className)}
    />
  )
}
