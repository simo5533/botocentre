"use client"

import type { ReactNode } from "react"
import { Menu } from "lucide-react"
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
 * En-tête unifié des portails connectés — carte blanche flottante (maquette BoToSchool).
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
    <header className={cn("portal-header admin-header safe-top", className)}>
      <div className="portal-header-card flex h-[58px] items-center justify-between gap-2 px-3 sm:h-[62px] sm:gap-3 sm:px-4 md:h-[66px] md:px-5">
        <div className="header-left flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5">
          {showMenuButton && onMenuClick && (
            <button
              type="button"
              className="portal-header-menu-btn lg:hidden"
              onClick={onMenuClick}
              aria-label="Ouvrir le menu"
            >
              <Menu className="h-5 w-5" strokeWidth={2.25} />
            </button>
          )}

          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <PortalHeaderBrand href={logoHref} />
            <div className="header-intro-wrap hidden min-w-0 sm:block">
              <PortalHeaderIntro />
            </div>
          </div>
        </div>

        {center ? (
          <div className="mx-1 hidden min-w-0 flex-1 items-center lg:flex">{center}</div>
        ) : null}

        <div className="header-actions flex shrink-0 items-center gap-1 sm:gap-1.5 md:gap-2">
          {actions}
        </div>
      </div>
    </header>
  )
}
