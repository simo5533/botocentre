"use client"

import { Suspense, useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { PortalConnectedFooter } from "@/frontend/components/portal/PortalConnectedFooter"
import { PortalNavSidebar } from "@/frontend/components/portal/PortalNavSidebar"
import { PortalTopNavbar } from "@/frontend/components/portal/PortalTopNavbar"
import { ProfMobileNav } from "@/frontend/components/prof/ProfMobileNav"
import { PageEnter } from "@/frontend/components/motion/PageEnter"
import { PROF_DASHBOARD_NAV } from "@/lib/prof-dashboard-nav"
import { AICompanion } from "@/frontend/components/ai-companion/AICompanion"

const HIDE_SHELL = ["/prof/login"]

export function ProfShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [displayName, setDisplayName] = useState("Espace professeur")

  const showShell = pathname && !HIDE_SHELL.some((p) => pathname === p)

  useEffect(() => {
    if (!showShell) return
    fetch("/api/prof/auth/me", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.success && d.data?.prof) {
          const p = d.data.prof
          const name = [p.firstName, p.lastName].filter(Boolean).join(" ")
          setDisplayName(name || p.email || "Espace professeur")
        }
      })
      .catch(() => {})
  }, [showShell])

  const handleLogout = async () => {
    await fetch("/api/prof/auth/logout", { method: "POST", credentials: "include" }).catch(() => {})
    router.replace("/prof/login")
  }

  if (!showShell) {
    return <>{children}</>
  }

  return (
    <div className="flex min-h-dvh bg-transparent">
      <Suspense fallback={<aside className="hidden w-[272px] shrink-0 lg:block" aria-hidden />}>
        <PortalNavSidebar items={[...PROF_DASHBOARD_NAV]} logoHref="/prof/dashboard" serviceRole="prof" />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <PortalTopNavbar
          displayName={displayName}
          subtitle="Professeur"
          logoHref="/prof/dashboard"
          onLogout={handleLogout}
        />
        <Suspense fallback={null}>
          <ProfMobileNav />
        </Suspense>
        <main
          id="main-content"
          className="portal-connected-cards-scope portal-student-cards-scope portal-page-padding flex-1"
        >
          <PageEnter className="portal-content-shell space-y-6 sm:space-y-8">{children}</PageEnter>
        </main>
        <PortalConnectedFooter />
      </div>
      <AICompanion portal="prof" />
    </div>
  )
}
