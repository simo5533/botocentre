"use client"

import { LogOut, User } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { PortalShellHeader } from "@/frontend/components/portal/PortalShellHeader"

interface PortalTopNavbarProps {
  displayName: string
  subtitle?: string
  logoHref?: string
  envelopeBanner?: boolean
  onLogout: () => void
}

export function PortalTopNavbar({
  displayName,
  subtitle,
  logoHref = "/parent/dashboard",
  envelopeBanner = false,
  onLogout,
}: PortalTopNavbarProps) {
  return (
    <PortalShellHeader
      logoHref={logoHref}
      envelopeBanner={envelopeBanner}
      showMenuButton={false}
      actions={
        <>
          <div className="hidden text-right lg:block">
            <p className="text-sm font-semibold text-slate-900">{displayName}</p>
            {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
          </div>
          <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 border-blue-200 bg-blue-100 shadow-sm">
            <User className="h-5 w-5 text-blue-600" />
          </div>
          <Button
            onClick={onLogout}
            variant="ghost"
            size="sm"
            className="text-slate-700 hover:bg-slate-100 hover:text-slate-900"
          >
            <LogOut className="mr-2 h-4 w-4" />
            <span className="hidden sm:inline">Déconnexion</span>
          </Button>
        </>
      }
    />
  )
}
