import type { LucideIcon } from "lucide-react"
import { LayoutDashboard, ClipboardList, MessageSquare, Wallet } from "lucide-react"

export type ParentNavEntry = {
  label: string
  href: string
  icon: LucideIcon
}

export const PARENT_DASHBOARD_NAV: ParentNavEntry[] = [
  { label: "Tableau de bord", href: "/parent/dashboard", icon: LayoutDashboard },
  { label: "Absences", href: "/parent/absences", icon: ClipboardList },
  { label: "Matières et paiements", href: "/parent/payments", icon: Wallet },
  { label: "Communication", href: "/parent/communication", icon: MessageSquare },
]

export function isParentNavEntryActive(href: string, pathname: string): boolean {
  if (href === pathname) return true
  if (href !== "/" && pathname.startsWith(`${href}/`)) return true
  return false
}
