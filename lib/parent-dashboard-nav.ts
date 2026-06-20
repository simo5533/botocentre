import type { LucideIcon } from "lucide-react"
import {
  LayoutDashboard,
  ClipboardList,
  MessageSquare,
  Compass,
  Bus,
  Users,
  PackageSearch,
  Images,
} from "lucide-react"

export type ParentNavEntry = {
  label: string
  href: string
  icon: LucideIcon
}

export const PARENT_DASHBOARD_NAV: ParentNavEntry[] = [
  { label: "Tableau de bord", href: "/parent/dashboard", icon: LayoutDashboard },
  { label: "Absences", href: "/parent/absences", icon: ClipboardList },
  { label: "Communication", href: "/parent/communication", icon: MessageSquare },
  { label: "Orientation & Concours", href: "/parent/orientation", icon: Compass },
  { label: "Galerie", href: "/parent/gallery", icon: Images },
  { label: "Transport", href: "/parent/transport", icon: Bus },
  { label: "Association parents", href: "/parent/association", icon: Users },
  { label: "Objets perdus", href: "/parent/objets-perdus", icon: PackageSearch },
]

export function isParentNavEntryActive(href: string, pathname: string): boolean {
  if (href === pathname) return true
  if (href !== "/" && pathname.startsWith(`${href}/`)) return true
  return false
}
