"use client"

import { usePathname } from "next/navigation"
import { PortalServicesDrawer } from "@/frontend/components/portal/PortalServicesDrawer"
import { PARENT_DASHBOARD_NAV, isParentNavEntryActive } from "@/lib/parent-dashboard-nav"

type Props = {
  className?: string
  sticky?: boolean
}

export function ParentMobileNav({ className, sticky = true }: Props) {
  const pathname = usePathname() ?? ""

  return (
    <PortalServicesDrawer
      items={PARENT_DASHBOARD_NAV.map((entry) => ({
        key: entry.href,
        label: entry.label,
        href: entry.href,
        icon: entry.icon,
        active: isParentNavEntryActive(entry.href, pathname),
      }))}
      variant="parent"
      serviceRole="parent"
      logoHref="/parent/dashboard"
      drawerLabel="Services de l'espace parent"
      sticky={sticky}
      className={className}
    />
  )
}
