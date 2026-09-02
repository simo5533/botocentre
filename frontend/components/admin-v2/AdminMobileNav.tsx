"use client"

import { usePathname } from "next/navigation"
import type { LucideIcon } from "lucide-react"
import { PortalServicesDrawer } from "@/frontend/components/portal/PortalServicesDrawer"

type AdminNavItem = {
  name: string
  href: string
  icon: LucideIcon
  iconSrc?: string
  iconSrcRounded?: boolean
}

type AdminNavSection = {
  id: string
  label: string
  collapsible: boolean
  items: AdminNavItem[]
}

type Props = {
  items: AdminNavItem[]
  /** Rubriques de la barre latérale PC, reprises à l'identique sur mobile. */
  sections?: AdminNavSection[]
  openSections?: Record<string, boolean>
  onToggleSection?: (id: string) => void
  className?: string
  /** Barre collante sous l'en-tête (défaut) ou bouton dans le flux. */
  sticky?: boolean
}

export function AdminMobileNav({
  items,
  sections,
  openSections,
  onToggleSection,
  className,
  sticky = true,
}: Props) {
  const pathname = usePathname() ?? ""

  const toDrawerItem = (entry: AdminNavItem) => ({
    key: entry.href,
    label: entry.name,
    href: entry.href,
    icon: entry.icon,
    iconSrc: entry.iconSrc,
    iconSrcRounded: entry.iconSrcRounded,
    active: pathname === entry.href || pathname.startsWith(`${entry.href}/`),
  })

  return (
    <PortalServicesDrawer
      items={items.map(toDrawerItem)}
      groups={sections?.map((section) => ({
        id: section.id,
        label: section.label,
        collapsible: section.collapsible,
        items: section.items.map(toDrawerItem),
      }))}
      openGroups={openSections}
      onToggleGroup={onToggleSection}
      variant="admin"
      serviceRole="admin"
      logoHref="/admin/dashboard"
      drawerLabel="Menu administration"
      sticky={sticky}
      className={className}
    />
  )
}
