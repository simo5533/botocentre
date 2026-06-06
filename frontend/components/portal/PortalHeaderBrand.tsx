"use client"

import Link from "next/link"
import { PortalBrandLogo } from "@/frontend/components/portal/PortalBrandLogo"

type PortalHeaderBrandProps = {
  href?: string
  className?: string
}

export function PortalHeaderBrand({ href = "/admin/dashboard", className }: PortalHeaderBrandProps) {
  const img = <PortalBrandLogo className={className} priority />

  if (href) {
    return (
      <Link href={href} className="portal-header-brand shrink-0 bg-transparent">
        {img}
      </Link>
    )
  }

  return <div className="portal-header-brand shrink-0 bg-transparent">{img}</div>
}
