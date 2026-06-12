"use client"

import type { ReactNode } from "react"
import { Menu } from "lucide-react"
import { PortalHeaderBrand } from "@/frontend/components/portal/PortalHeaderBrand"
import { PORTAL_MOBILE_TAGLINE } from "@/lib/portal-brand"
import { cn } from "@/lib/utils"

type PortalShellHeaderProps = {
  logoHref?: string
  /** Afficher le logo BoToSchool dans la barre. */
  showLogo?: boolean
  /** Fond photo enveloppe sur la bannière header (parent, prof). */
  envelopeBanner?: boolean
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
  showLogo = true,
  envelopeBanner = false,
  onMenuClick,
  showMenuButton = true,
  center,
  actions,
  className,
}: PortalShellHeaderProps) {
  const centeredPageTitle = !showLogo && Boolean(center)

  return (
    <header className={cn("portal-header admin-header safe-top", className)}>
      <div
        className={cn(
          "portal-header-card relative flex min-h-[58px] items-center gap-2 px-3 py-2 sm:min-h-[62px] sm:gap-3 sm:px-4 sm:py-0 md:min-h-[66px] md:px-5",
          envelopeBanner && "portal-header-card-envelope",
          centeredPageTitle && "portal-header-card-centered-title",
        )}
      >
        {centeredPageTitle ? (
          <>
            <div className="header-left relative z-10 flex shrink-0 items-center">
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
            </div>

            <div className="portal-header-title-centered">{center}</div>

            <div className="header-actions relative z-10 ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5 md:gap-2">
              {actions}
            </div>
          </>
        ) : (
          <>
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

              {showLogo ? (
                <div className="portal-header-brand-block min-w-0">
                  <PortalHeaderBrand href={logoHref} />
                  <p className="portal-header-mobile-tagline lg:hidden">{PORTAL_MOBILE_TAGLINE}</p>
                </div>
              ) : null}
            </div>

            {center ? (
              <div className="mx-1 hidden min-w-0 flex-1 items-center justify-center lg:flex">{center}</div>
            ) : null}

            <div className="header-actions flex shrink-0 items-center gap-1 sm:gap-1.5 md:gap-2">
              {actions}
            </div>
          </>
        )}
      </div>
    </header>
  )
}
