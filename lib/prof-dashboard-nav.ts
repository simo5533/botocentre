import type { LucideIcon } from "lucide-react"
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  FileText,
  Mail,
  UserX,
  CalendarDays,
  Compass,
} from "lucide-react"

export type ProfNavSection =
  | "overview"
  | "classes"
  | "notes"
  | "rapports"
  | "communication"
  | "absences"
  | "schedule"

export type ProfNavEntry = {
  label: string
  href: string
  icon: LucideIcon
  /** Section sur /prof/dashboard (undefined = page dédiée) */
  section?: ProfNavSection
}

/** Menu professeur — services disponibles (sidebar + drawer mobile) */
export const PROF_DASHBOARD_NAV: ProfNavEntry[] = [
  { label: "Tableau de bord", href: "/prof/dashboard", icon: LayoutDashboard, section: "overview" },
  { label: "Mes classes", href: "/prof/dashboard?section=classes", icon: Users, section: "classes" },
  { label: "Notes", href: "/prof/dashboard?section=notes", icon: ClipboardList, section: "notes" },
  { label: "Rapports", href: "/prof/dashboard?section=rapports", icon: FileText, section: "rapports" },
  {
    label: "Communication parents",
    href: "/prof/dashboard?section=communication",
    icon: Mail,
    section: "communication",
  },
  {
    label: "Absences & retards",
    href: "/prof/dashboard?section=absences",
    icon: UserX,
    section: "absences",
  },
  {
    label: "Emploi du temps",
    href: "/prof/dashboard?section=schedule",
    icon: CalendarDays,
    section: "schedule",
  },
  { label: "Orientation & Concours", href: "/prof/orientation", icon: Compass },
]

export function isProfNavEntryActive(
  href: string,
  pathname: string,
  searchSection: string | null = null,
): boolean {
  const [path, query] = href.split("?")
  if (pathname !== path && !(path !== "/" && pathname.startsWith(`${path}/`))) {
    return false
  }

  if (path === "/prof/orientation") {
    return pathname === path || pathname.startsWith(`${path}/`)
  }

  if (path !== "/prof/dashboard") {
    return pathname === path || pathname.startsWith(`${path}/`)
  }

  const params = query ? new URLSearchParams(query) : null
  const wanted = params?.get("section") ?? null

  if (!wanted || wanted === "overview") {
    return !searchSection || searchSection === "overview"
  }
  return searchSection === wanted
}
