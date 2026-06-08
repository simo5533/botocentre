"use client"

import { Suspense } from "react"
import { usePathname } from "next/navigation"
import { StudentMobileNav } from "@/frontend/components/StudentMobileNav"

function DashboardLayoutInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isMainDashboard = pathname === "/dashboard"

  return (
    <>
      {!isMainDashboard && (
        <div className="sticky top-0 z-30 w-full border-b border-blue-100/80 bg-white/95 px-3 py-2 backdrop-blur-xl safe-top lg:hidden">
          <StudentMobileNav />
        </div>
      )}
      {children}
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
