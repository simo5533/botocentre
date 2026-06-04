"use client"

import Image from "next/image"
import Link from "next/link"
import { PORTAL_HEADER_LOGO_SRC } from "@/lib/portal-brand"

type PortalHeaderBrandProps = {
  href?: string
  className?: string
}

export function PortalHeaderBrand({ href = "/admin/dashboard", className }: PortalHeaderBrandProps) {
  const img = (
    <Image
      src={PORTAL_HEADER_LOGO_SRC}
      alt="BoToSchool — Portail scolaire intelligent"
      width={180}
      height={60}
      priority
      unoptimized
      className="logo-header h-[42px] w-auto shrink-0 object-contain md:h-[54px]"
    />
  )

  if (href) {
    return (
      <Link href={href} className={`shrink-0 ${className ?? ""}`}>
        {img}
      </Link>
    )
  }

  return <div className={`shrink-0 ${className ?? ""}`}>{img}</div>
}
