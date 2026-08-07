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
      width={2532}
      height={2724}
      priority={priority}
      quality={100}
      sizes="(max-width: 640px) 80px, (max-width: 1024px) 96px, 120px"
      className={cn("logo-header shrink-0 bg-transparent object-contain object-center", className)}
    />
  )
}
