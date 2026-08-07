"use client"

import Link from "next/link"
import { PortalBrandLogo } from "@/frontend/components/portal/PortalBrandLogo"
import { cn } from "@/lib/utils"

type PortalHeaderBrandProps = {
  href?: string
  className?: string
}

export function PortalHeaderBrand({ href = "/admin/dashboard", className }: PortalHeaderBrandProps) {
  const img = <PortalBrandLogo className={className} priority />

  if (href) {
    return (
      <Link href={href} className={cn("portal-header-brand shrink-0 bg-transparent", className)}>
        {img}
      </Link>
    )
  }

  return <div className={cn("portal-header-brand shrink-0 bg-transparent", className)}>{img}</div>
}
