"use client"

import { useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import {
  LayoutDashboard,
  ClipboardList,
  MessageSquare,
  Compass,
  Bus,
  Users,
  PackageSearch,
} from "lucide-react"
import { PortalConnectedFooter } from "@/frontend/components/portal/PortalConnectedFooter"
import { PortalNavSidebar } from "@/frontend/components/portal/PortalNavSidebar"
import { PortalTopNavbar } from "@/frontend/components/portal/PortalTopNavbar"

const HIDE_SHELL = ["/parent/login"]

const PARENT_NAV = [
  { label: "Tableau de bord", href: "/parent/dashboard", icon: LayoutDashboard },
  { label: "Absences", href: "/parent/absences", icon: ClipboardList },
  { label: "Communication", href: "/parent/communication", icon: MessageSquare },
  { label: "Orientation & Concours", href: "/parent/orientation", icon: Compass },
  { label: "Transport", href: "/parent/transport", icon: Bus },
  { label: "Association parents", href: "/parent/association", icon: Users },
  { label: "Objets perdus", href: "/parent/objets-perdus", icon: PackageSearch },
] as const

export function ParentShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [displayName, setDisplayName] = useState("Espace parent")

  const showShell = pathname && !HIDE_SHELL.some((p) => pathname === p || pathname.startsWith(`${p}/`))

  useEffect(() => {
    if (!showShell) return
    const token = typeof window !== "undefined" ? sessionStorage.getItem("parent-token") : null
    const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {}
    fetch("/api/parent/me", { credentials: "include", headers })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.success && d.data?.parent) {
          const p = d.data.parent
          const name = [p.firstName, p.lastName].filter(Boolean).join(" ")
          setDisplayName(name || p.email || "Espace parent")
        }
      })
      .catch(() => {})
  }, [showShell])

  const handleLogout = () => {
    if (typeof window !== "undefined") sessionStorage.removeItem("parent-token")
    fetch("/api/parent/auth/logout", { method: "POST", credentials: "include" }).then(() =>
      router.replace("/parent/login"),
    )
  }

  if (!showShell) {
    return <>{children}</>
  }

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-white/25 via-sky-50/20 to-blue-50/15">
      <PortalNavSidebar items={[...PARENT_NAV]} subtitle="Espace parent" />
      <div className="flex min-w-0 flex-1 flex-col">
        <PortalTopNavbar displayName={displayName} subtitle="Parent" onLogout={handleLogout} />
        <main id="main-content" className="portal-connected-cards-scope flex-1 overflow-y-auto">
          <div className="mx-auto max-w-7xl space-y-8 p-6 lg:p-8">{children}</div>
        </main>
        <PortalConnectedFooter />
      </div>
    </div>
  )
}
