"use client"

import { usePathname } from "next/navigation"
import type { LucideIcon } from "lucide-react"
import { PortalServicesDrawer } from "@/frontend/components/portal/PortalServicesDrawer"

type AdminNavItem = {
  name: string
  href: string
  icon: LucideIcon
}

type Props = {
  items: AdminNavItem[]
  className?: string
  /** Barre collante sous l'en-tête (défaut) ou bouton dans le flux. */
  sticky?: boolean
}

export function AdminMobileNav({ items, className, sticky = true }: Props) {
  const pathname = usePathname() ?? ""

  return (
    <PortalServicesDrawer
      items={items.map((entry) => ({
        key: entry.href,
        label: entry.name,
        href: entry.href,
        icon: entry.icon,
        active: pathname === entry.href || pathname.startsWith(`${entry.href}/`),
      }))}
      variant="admin"
      serviceRole="admin"
      logoHref="/admin/dashboard"
      drawerLabel="Menu administration"
      sticky={sticky}
      className={className}
    />
  )
}
