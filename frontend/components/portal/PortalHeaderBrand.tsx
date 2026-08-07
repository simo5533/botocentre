"use client"

import Link from "next/link"
import { PortalBrandLogo } from "@/frontend/components/portal/PortalBrandLogo"
import { PORTAL_HEADER_TAGLINE } from "@/lib/portal-brand"
import { cn } from "@/lib/utils"

type PortalHeaderBrandProps = {
  href?: string
  className?: string
  /** Afficher l’accroche à côté du logo (défaut : oui). */
  showTagline?: boolean
}

export function PortalHeaderBrand({
  href = "/admin/dashboard",
  className,
  showTagline = true,
}: PortalHeaderBrandProps) {
  const content = (
    <>
      <PortalBrandLogo className={className} priority />
      {showTagline ? (
        <span className="portal-header-tagline">{PORTAL_HEADER_TAGLINE}</span>
      ) : null}
    </>
  )

  if (href) {
    return (
      <Link
        href={href}
        className={cn(
          "portal-header-brand inline-flex min-w-0 max-w-full items-center gap-2.5 bg-transparent sm:gap-3",
        )}
        aria-label={`BotoSchool — ${PORTAL_HEADER_TAGLINE}`}
      >
        {content}
      </Link>
    )
  }

  return (
    <div className="portal-header-brand inline-flex min-w-0 max-w-full items-center gap-2.5 bg-transparent sm:gap-3">
      {content}
    </div>
  )
}
