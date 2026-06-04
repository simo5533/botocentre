"use client"

import type { ReactNode } from "react"
import { Menu } from "lucide-react"
import { Button } from "@/frontend/components/ui/button"
import { PortalHeaderBrand } from "@/frontend/components/portal/PortalHeaderBrand"
import { PortalHeaderIntro } from "@/frontend/components/portal/PortalHeaderIntro"
import { cn } from "@/lib/utils"

type PortalShellHeaderProps = {
  logoHref?: string
  onMenuClick?: () => void
  showMenuButton?: boolean
  center?: ReactNode
  actions: ReactNode
  className?: string
}

/**
 * En-tête unifié des portails connectés (admin, étudiant, parent, prof).
 */
export function PortalShellHeader({
  logoHref = "/admin/dashboard",
  onMenuClick,
  showMenuButton = true,
  center,
  actions,
  className,
}: PortalShellHeaderProps) {
  return (
    <header
      className={cn(
        "portal-header admin-header sticky top-0 z-40 safe-top",
        className,
      )}
    >
      <div className="flex h-[76px] md:h-[84px] items-center justify-between gap-2 px-4 md:px-6">
        <div className="header-left flex min-w-0 flex-1 items-center gap-2.5 md:gap-4">
          {showMenuButton && onMenuClick && (
            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10 shrink-0 rounded-2xl text-[#0B3A67] hover:bg-blue-50 lg:hidden"
              onClick={onMenuClick}
              aria-label="Ouvrir le menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
          )}
          <PortalHeaderBrand href={logoHref} />
          <div className="header-intro-wrap min-w-0 flex-1 border-l border-[rgba(29,111,255,0.15)] pl-2.5 md:pl-3">
            <PortalHeaderIntro />
          </div>
        </div>

        {center ? (
          <div className="mx-2 hidden min-w-0 flex-1 items-center lg:flex">{center}</div>
        ) : null}

        <div className="header-actions flex shrink-0 items-center gap-2 md:gap-3.5">{actions}</div>
      </div>
    </header>
  )
}
