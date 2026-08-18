"use client"

import { Suspense, useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { PortalConnectedFooter } from "@/frontend/components/portal/PortalConnectedFooter"
import { PortalNavSidebar } from "@/frontend/components/portal/PortalNavSidebar"
import { PortalTopNavbar } from "@/frontend/components/portal/PortalTopNavbar"
import { ParentMobileNav } from "@/frontend/components/parent/ParentMobileNav"
import { PageEnter } from "@/frontend/components/motion/PageEnter"
import { PARENT_DASHBOARD_NAV } from "@/lib/parent-dashboard-nav"
import { AICompanion } from "@/frontend/components/ai-companion/AICompanion"

const HIDE_SHELL = ["/parent/login"]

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
    <div className="flex min-h-dvh bg-transparent">
      <Suspense fallback={<aside className="hidden w-[272px] shrink-0 lg:block" aria-hidden />}>
        <PortalNavSidebar items={[...PARENT_DASHBOARD_NAV]} logoHref="/parent/dashboard" serviceRole="parent" />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <PortalTopNavbar
          displayName={displayName}
          subtitle="Parent"
          logoHref="/parent/dashboard"
          onLogout={handleLogout}
        />
        <Suspense fallback={null}>
          <ParentMobileNav />
        </Suspense>
        <main
          id="main-content"
          className="portal-connected-cards-scope portal-student-cards-scope portal-page-padding flex-1"
        >
          <PageEnter className="portal-content-shell space-y-6 sm:space-y-8">{children}</PageEnter>
        </main>
        <PortalConnectedFooter />
      </div>
      <AICompanion portal="parent" />
    </div>
  )
}
