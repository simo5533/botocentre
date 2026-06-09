"use client"

import Image from "next/image"
import { PORTAL_HEADER_LOGO_SRC } from "@/lib/portal-brand"
import { cn } from "@/lib/utils"

type PortalBrandLogoProps = {
  className?: string
  priority?: boolean
  alt?: string
}

/** Logo BoToSchool transparent — header, login, sidebars, tous les comptes. */
export function PortalBrandLogo({
  className,
  priority = false,
  alt = "BoToSchool — Le cerveau digital de votre établissement",
}: PortalBrandLogoProps) {
  return (
    <Image
      src={PORTAL_HEADER_LOGO_SRC}
      alt={alt}
      width={946}
      height={321}
      priority={priority}
      unoptimized
      className={cn("logo-header shrink-0 bg-transparent object-contain object-center", className)}
    />
  )
}
