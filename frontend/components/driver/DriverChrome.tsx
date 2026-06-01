"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname, useRouter } from "next/navigation"
import { Bus, LogOut } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"

const HIDE_CHROME = ["/driver/login"]

export function DriverChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const showBar = pathname && !HIDE_CHROME.some((p) => pathname === p)

  const handleLogout = async () => {
    await fetch("/api/driver/auth/logout", { method: "POST", credentials: "include" }).catch(() => {})
    router.replace("/driver/login")
  }

  return (
    <>
      {showBar && (
        <header className="admin-mobile-header sticky top-0 z-20 safe-top">
          <div className="flex min-h-[52px] items-center gap-2 px-3 py-2 sm:px-4">
            <div className="flex min-w-0 flex-1 items-center justify-center">
              <Link href="/driver/transport" className="flex flex-col items-center">
                <Image
                  src="/botoschool-logo-wide-v1.png"
                  alt="BoToSchool"
                  width={480}
                  height={144}
                  className="h-8 w-auto max-w-[148px] object-contain"
                />
                <span className="mt-0.5 text-[10px] font-medium text-slate-500">
                  Transport scolaire
                </span>
              </Link>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button type="button" className="admin-avatar-ring sm:hidden" aria-hidden>
                <Bus className="h-4 w-4" />
              </button>
              <Button variant="ghost" size="sm" onClick={handleLogout} className="min-h-9 text-slate-600">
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
