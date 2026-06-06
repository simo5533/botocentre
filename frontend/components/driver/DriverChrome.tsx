"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Bus, LogOut } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { PortalConnectedFooter } from "@/frontend/components/portal/PortalConnectedFooter"
import { PortalShellHeader } from "@/frontend/components/portal/PortalShellHeader"

const HIDE_CHROME = ["/driver/login"]

export function DriverChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const showBar = pathname && !HIDE_CHROME.some((p) => pathname === p || pathname.startsWith(`${p}/`))

  const handleLogout = async () => {
    await fetch("/api/driver/auth/logout", { method: "POST", credentials: "include" }).catch(() => {})
    router.replace("/driver/login")
  }

  return (
    <div className="flex min-h-dvh flex-col">
      {showBar && (
        <PortalShellHeader
          logoHref="/driver/transport"
          showMenuButton={false}
          actions={
            <>
              <button type="button" className="admin-avatar-ring sm:hidden" aria-hidden>
                <Bus className="h-4 w-4" />
              </button>
              <Button variant="ghost" size="sm" onClick={handleLogout} className="min-h-9 text-slate-600 hover:text-slate-900">
                <LogOut className="h-4 w-4 md:mr-1.5" />
                <span className="hidden md:inline">Déconnexion</span>
              </Button>
            </>
          }
        />
      )}
      <div className="flex flex-1 flex-col">{children}</div>
      {showBar && <PortalConnectedFooter />}
    </div>
  )
}
