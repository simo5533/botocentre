"use client"

import { Suspense, useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { PortalConnectedFooter } from "@/frontend/components/portal/PortalConnectedFooter"
import { PortalNavSidebar } from "@/frontend/components/portal/PortalNavSidebar"
import { PortalTopNavbar } from "@/frontend/components/portal/PortalTopNavbar"
import { ProfMobileNav } from "@/frontend/components/prof/ProfMobileNav"
import { PROF_DASHBOARD_NAV } from "@/lib/prof-dashboard-nav"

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
    <div className="flex min-h-screen bg-gradient-to-br from-white/25 via-sky-50/20 to-blue-50/15">
      <PortalNavSidebar
        items={[...PROF_DASHBOARD_NAV]}
        logoHref="/prof/dashboard"
        title="BoToSchool"
        subtitle="Espace professeur"
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <PortalTopNavbar
          displayName={displayName}
          subtitle="Professeur"
          logoHref="/prof/dashboard"
          envelopeBanner
          onLogout={handleLogout}
        />
        <main id="main-content" className="portal-connected-cards-scope portal-student-cards-scope flex-1 overflow-y-auto">
          <div className="mx-auto max-w-7xl space-y-8 p-6 lg:p-8">
            <Suspense fallback={null}>
              <ProfMobileNav />
            </Suspense>
            {children}
          </div>
        </main>
        <PortalConnectedFooter />
      </div>
    </div>
  )
}
