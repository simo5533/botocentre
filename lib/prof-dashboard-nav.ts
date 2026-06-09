import type { LucideIcon } from "lucide-react"
import { LayoutDashboard, Compass } from "lucide-react"

export type ProfNavEntry = {
  label: string
  href: string
  icon: LucideIcon
}

export const PROF_DASHBOARD_NAV: ProfNavEntry[] = [
  { label: "Tableau de bord", href: "/prof/dashboard", icon: LayoutDashboard },
  { label: "Orientation & Concours", href: "/prof/orientation", icon: Compass },
]

export function isProfNavEntryActive(href: string, pathname: string): boolean {
  if (href === pathname) return true
  if (href !== "/" && pathname.startsWith(`${href}/`)) return true
  return false
}
