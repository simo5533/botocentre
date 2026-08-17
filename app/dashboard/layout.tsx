"use client"

import { Suspense } from "react"
import { usePathname } from "next/navigation"
import { AICompanion } from "@/frontend/components/ai-companion/AICompanion"
import { DashboardShell } from "@/frontend/components/dashboard-v2/DashboardShell"

function DashboardLayoutInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isMainDashboard = pathname === "/dashboard"

  return (
    <>
      {isMainDashboard ? children : <DashboardShell showMobileServicesBar>{children}</DashboardShell>}
      <AICompanion portal="student" />
    </>
  )
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <DashboardLayoutInner>{children}</DashboardLayoutInner>
    </Suspense>
  )
}
