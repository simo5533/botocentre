"use client"

import Link from "next/link"
import Image from "next/image"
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
        <header className="admin-mobile-header sticky top-0 z-20 safe-top">
          <div className="flex items-center gap-2 px-3 min-h-[52px] py-2 sm:px-4">
            <div className="flex min-w-0 flex-1 items-center justify-center">
              <Link href="/prof/dashboard" className="flex flex-col items-center">
                <Image
                  src="/botoschool-logo-wide-v1.png"
                  alt="BoToSchool"
                  width={480}
                  height={144}
                  className="h-8 w-auto max-w-[148px] object-contain"
                />
                <span className="mt-0.5 text-[10px] font-medium text-slate-500">
                  L&apos;excellence en mouvement
                </span>
              </Link>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <Button variant="outline" size="sm" asChild className="hidden min-h-9 sm:inline-flex">
                <Link href="/prof/dashboard">
                  <Home className="mr-1.5 h-4 w-4" />
                  Accueil
                </Link>
              </Button>
              <div className="admin-avatar-ring sm:hidden">
                <GraduationCap className="h-4 w-4" />
              </div>
              <Button variant="ghost" size="sm" onClick={handleLogout} className="min-h-9">
                <LogOut className="h-4 w-4 sm:mr-1.5" />
                <span className="hidden sm:inline">Déconnexion</span>
              </Button>
            </div>
          </div>
        </header>
      )}
      {children}
    </>
  )
}
