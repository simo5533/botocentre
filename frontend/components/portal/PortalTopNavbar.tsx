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
      showLogo={false}
      envelopeBanner={envelopeBanner}
      showMenuButton={false}
      leading={
        <div className="portal-header-context min-w-0">
          <p className="portal-header-context-title truncate">{displayName}</p>
          {subtitle ? <p className="portal-header-context-subtitle">{subtitle}</p> : null}
        </div>
      }
      actions={
        <>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-blue-200/90 bg-blue-50 shadow-[0_1px_4px_rgba(16,42,67,0.08)]">
            <User className="h-5 w-5 text-blue-600" />
          </div>
          <Button
            onClick={onLogout}
            variant="ghost"
            size="sm"
            className="portal-header-text-action min-h-10 text-slate-700 hover:bg-slate-100/80 hover:text-slate-900"
          >
            <LogOut className="mr-2 h-4 w-4" />
            <span className="hidden sm:inline">Déconnexion</span>
          </Button>
        </>
      }
    />
  )
}
