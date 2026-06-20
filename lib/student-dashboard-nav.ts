import type { LucideIcon } from "lucide-react"
import {
  LayoutDashboard,
  FileText,
  FolderOpen,
  PenTool,
  Calendar,
  Users,
  MessageCircle,
  ClipboardList,
  FileCheck,
  Bus,
  UtensilsCrossed,
  PackageSearch,
  Compass,
  Images,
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

/** Menu étudiant — aligné desktop (sidebar) et mobile */
export const STUDENT_DASHBOARD_NAV: StudentDashboardNavEntry[] = [
  { id: "overview", label: "Tableau de bord", icon: LayoutDashboard, section: "overview" },
  { id: "notes", label: "Mes notes", icon: FileCheck, section: "notes" },
  { id: "absences", label: "Absences", icon: ClipboardList, section: "absences" },
  { id: "class", label: "Messages de la classe", icon: Users, section: "class" },
  { id: "calendar", label: "Calendrier", icon: Calendar, section: "calendar" },
  {
    id: "gallery",
    label: "Galerie",
    icon: Images,
    section: "overview",
    href: "/dashboard/gallery",
  },
  {
    id: "orientation",
    label: "Orientation & Concours",
    icon: Compass,
    section: "overview",
    href: "/dashboard/orientation",
  },
  { id: "attestations", label: "Attestations", icon: FileText, section: "attestations" },
  { id: "documents", label: "Documents", icon: FolderOpen, section: "documents" },
  {
    id: "inscriptions",
    label: "Inscriptions",
    icon: PenTool,
    section: "inscriptions",
    href: "/dashboard/inscriptions",
  },
  { id: "canteen", label: "Cantine", icon: UtensilsCrossed, section: "canteen" },
  { id: "transport", label: "Transport", icon: Bus, section: "overview", href: "/dashboard/transport" },
  {
    id: "objets-perdus",
    label: "Objets perdus",
    icon: PackageSearch,
    section: "overview",
    href: "/dashboard/objets-perdus",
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
