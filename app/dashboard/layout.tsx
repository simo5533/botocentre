"use client"

import { Suspense } from "react"
import { usePathname } from "next/navigation"
import { DashboardShell } from "@/frontend/components/dashboard-v2/DashboardShell"

function DashboardLayoutInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isMainDashboard = pathname === "/dashboard"

  if (isMainDashboard) {
    return <>{children}</>
  }

  return <DashboardShell showMobileServicesBar>{children}</DashboardShell>
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <DashboardLayoutInner>{children}</DashboardLayoutInner>
    </Suspense>
  )
}
