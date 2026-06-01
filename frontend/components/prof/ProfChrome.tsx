"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { GraduationCap, Home, LogOut } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"

const HIDE_CHROME = ["/prof/login", "/prof/dashboard"]

export function ProfChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const showBar = pathname && !HIDE_CHROME.some((p) => pathname === p)

  const handleLogout = async () => {
    await fetch("/api/prof/auth/logout", { method: "POST", credentials: "include" }).catch(() => {})
    router.replace("/prof/login")
  }

  return (
    <>
      {showBar && (
        <header className="sticky top-0 z-20 safe-top border-b border-blue-100/80 bg-white/90 shadow-sm backdrop-blur-md">
          <div className="portal-page-header mx-auto max-w-5xl px-3 py-2.5 sm:px-4">
            <div className="flex min-w-0 items-center gap-2">
              <div className="shrink-0 rounded-lg bg-gradient-to-br from-blue-100 to-indigo-50 p-2">
                <GraduationCap className="h-5 w-5 text-blue-700" aria-hidden />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900">Espace professeur</p>
                <p className="truncate text-xs text-slate-500">BoToSchool</p>
              </div>
            </div>
            <div className="portal-page-header-actions">
              <Button variant="outline" size="sm" asChild className="min-h-10 rounded-lg border-blue-200/80">
                <Link href="/prof/dashboard">
                  <Home className="mr-1.5 h-4 w-4" />
                  Accueil
                </Link>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="min-h-10 text-slate-600 hover:text-slate-900"
              >
                <LogOut className="mr-1.5 h-4 w-4" />
                Déconnexion
              </Button>
            </div>
          </div>
        </header>
      )}
      {children}
    </>
  )
}
