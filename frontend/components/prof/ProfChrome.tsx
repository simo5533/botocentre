"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { GraduationCap, Home, LogOut } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { PortalShellHeader } from "@/frontend/components/portal/PortalShellHeader"

const HIDE_CHROME = ["/prof/login"]

export function ProfChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const showBar = pathname && !HIDE_CHROME.some((p) => pathname === p || pathname.startsWith(`${p}/`))

  const handleLogout = async () => {
    await fetch("/api/prof/auth/logout", { method: "POST", credentials: "include" }).catch(() => {})
    router.replace("/prof/login")
  }

  return (
    <>
      {showBar && (
        <PortalShellHeader
          logoHref="/prof/dashboard"
          showMenuButton={false}
          actions={
            <>
              <Button variant="outline" size="sm" asChild className="hidden min-h-9 rounded-lg border-blue-200/80 md:inline-flex">
                <Link href="/prof/dashboard">
                  <Home className="mr-1.5 h-4 w-4" />
                  Accueil
                </Link>
              </Button>
              <div className="admin-avatar-ring sm:hidden">
                <GraduationCap className="h-4 w-4" />
              </div>
              <Button variant="ghost" size="sm" onClick={handleLogout} className="min-h-9 text-slate-600 hover:text-slate-900">
                <LogOut className="h-4 w-4 md:mr-1.5" />
                <span className="hidden md:inline">Déconnexion</span>
              </Button>
            </>
          }
        />
      )}
      {children}
    </>
  )
}
