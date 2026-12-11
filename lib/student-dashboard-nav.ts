import type { LucideIcon } from "lucide-react"
import {
  LayoutDashboard,
  FolderOpen,
  PenTool,
  Calendar,
  Users,
  MessageCircle,
  ClipboardList,
  FileCheck,
} from "lucide-react"
import type { DashboardSection } from "@/lib/types"

export type StudentDashboardNavEntry = {
  id: string
  label: string
  icon: LucideIcon
  section: DashboardSection
  /** Lien direct (sous-pages). Sinon section via query sur /dashboard */
  href?: string
}

/** Menu élève — cours de soutien (sidebar + menu mobile) */
export const STUDENT_DASHBOARD_NAV: StudentDashboardNavEntry[] = [
  { id: "overview", label: "Tableau de bord", icon: LayoutDashboard, section: "overview" },
  { id: "notes", label: "Mes notes", icon: FileCheck, section: "notes" },
  { id: "absences", label: "Absences", icon: ClipboardList, section: "absences" },
  { id: "class", label: "Messages du groupe", icon: Users, section: "class" },
  { id: "calendar", label: "Mon emploi du temps", icon: Calendar, section: "calendar" },
  { id: "documents", label: "Documents", icon: FolderOpen, section: "documents" },
  {
    id: "inscriptions",
    label: "Matières et paiements",
    icon: PenTool,
    section: "inscriptions",
    href: "/dashboard/inscriptions",
  },
  { id: "support", label: "Support", icon: MessageCircle, section: "support" },
]

export function studentNavHref(entry: StudentDashboardNavEntry): string {
  if (entry.href) return entry.href
  if (entry.section === "overview") return "/dashboard"
  return `/dashboard?section=${entry.section}`
}

export function isStudentNavEntryActive(
  entry: StudentDashboardNavEntry,
  pathname: string,
  searchSection: string | null
): boolean {
  if (entry.href) {
    if (entry.href.includes("?")) return false
    return pathname === entry.href || pathname.startsWith(`${entry.href}/`)
  }
  if (pathname !== "/dashboard") return false
  const section = searchSection ?? "overview"
  return entry.section === section
}
