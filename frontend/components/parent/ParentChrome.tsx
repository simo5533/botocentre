"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname, useRouter } from "next/navigation"
import { Home, LogOut, Users, ChevronDown } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"

const HIDE_CHROME = ["/parent/login", "/parent/dashboard"]

export function ParentChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const showBar = pathname && !HIDE_CHROME.some((p) => pathname === p || pathname.startsWith(`${p}/`))

  const handleLogout = () => {
    if (typeof window !== "undefined") sessionStorage.removeItem("parent-token")
    fetch("/api/parent/auth/logout", { method: "POST", credentials: "include" }).then(() =>
      router.replace("/parent/login"),
    )
  }

  return (
    <>
      {showBar && (
        <header className="admin-mobile-header sticky top-0 z-20 safe-top">
          <div className="flex items-center gap-2 px-3 min-h-[52px] py-2 sm:px-4">
            <div className="flex min-w-0 flex-1 items-center justify-center">
              <Link href="/parent/dashboard" className="flex flex-col items-center">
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
              <Button variant="outline" size="sm" asChild className="hidden min-h-9 rounded-lg border-blue-200/80 sm:inline-flex">
                <Link href="/parent/dashboard">
                  <Home className="mr-1.5 h-4 w-4" />
                  Accueil
                </Link>
              </Button>
              <button type="button" className="admin-avatar-ring sm:hidden" aria-hidden>
                <Users className="h-4 w-4" />
              </button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="min-h-9 text-slate-600 hover:text-slate-900"
              >
                <LogOut className="h-4 w-4 sm:mr-1.5" />
                <span className="hidden sm:inline">Déconnexion</span>
                <ChevronDown className="ml-0.5 hidden h-4 w-4 sm:inline" />
              </Button>
            </div>
          </div>
        </header>
      )}
      {children}
    </>
  )
}
