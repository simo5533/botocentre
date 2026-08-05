"use client"

import { usePathname, useSearchParams } from "next/navigation"
import { PortalServicesDrawer } from "@/frontend/components/portal/PortalServicesDrawer"
import { PROF_DASHBOARD_NAV, isProfNavEntryActive } from "@/lib/prof-dashboard-nav"

type Props = {
  className?: string
  sticky?: boolean
}

export function ProfMobileNav({ className, sticky = true }: Props) {
  const pathname = usePathname() ?? ""
  const searchParams = useSearchParams()
  const searchSection = searchParams.get("section")

  return (
    <PortalServicesDrawer
      items={PROF_DASHBOARD_NAV.map((entry) => ({
        key: entry.href,
        label: entry.label,
        href: entry.href,
        icon: entry.icon,
        active: isProfNavEntryActive(entry.href, pathname, searchSection),
      }))}
      variant="teacher"
      serviceRole="prof"
      logoHref="/prof/dashboard"
      drawerLabel="Services de l'espace professeur"
      sticky={sticky}
      className={className}
    />
  )
}
