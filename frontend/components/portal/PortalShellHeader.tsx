"use client"

import type { ReactNode } from "react"
import { Menu } from "lucide-react"
import { PortalHeaderBrand } from "@/frontend/components/portal/PortalHeaderBrand"
import { cn } from "@/lib/utils"

type PortalShellHeaderProps = {
  logoHref?: string
  /** Afficher le logo BotoSchool dans la barre (pages sans sidebar). */
  showLogo?: boolean
  /** Contexte de page aligné à gauche — titre, fil d'Ariane, sous-titre. */
  leading?: ReactNode
  /** Fond photo enveloppe sur la bannière header (parent, prof). */
  envelopeBanner?: boolean
  onMenuClick?: () => void
  showMenuButton?: boolean
  /** Zone centrale optionnelle (ex. recherche élève). */
  center?: ReactNode
  actions: ReactNode
  className?: string
}

/**
 * En-tête unifié des portails connectés.
 * Règle visuelle : sidebar = branding · topbar = contexte + actions.
 */
export function PortalShellHeader({
  logoHref = "/admin/dashboard",
  showLogo = true,
  leading,
  envelopeBanner = false,
  onMenuClick,
  showMenuButton = true,
  center,
  actions,
  className,
}: PortalShellHeaderProps) {
  const contextLayout = Boolean(leading) && !showLogo

  return (
    <header className={cn("portal-header admin-header safe-top", className)}>
      <div
        className={cn(
          "portal-header-card relative flex min-h-[56px] items-center gap-3 px-4 py-2 sm:min-h-[60px] sm:px-5 md:min-h-[68px] md:px-6",
          envelopeBanner && "portal-header-card-envelope",
          contextLayout && "portal-header-card--context",
        )}
      >
        <div className="header-left flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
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

          {leading ? (
            <div className="portal-header-leading min-w-0 flex-1">{leading}</div>
          ) : showLogo ? (
            <div className="portal-header-brand-block min-w-0 shrink-0">
              <PortalHeaderBrand href={logoHref} />
            </div>
          ) : null}
        </div>

        {center ? (
          <div className="hidden min-w-0 flex-1 items-center justify-center px-2 lg:flex">{center}</div>
        ) : null}

        <div className="header-actions portal-header-actions flex shrink-0 items-center gap-1.5 sm:gap-2">
          {actions}
        </div>
      </div>
    </header>
  )
}
