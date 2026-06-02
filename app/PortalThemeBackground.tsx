"use client"

import { usePathname } from "next/navigation"

/** Pages connexion / inscription — plume horizontale dédiée, pas ce fond. */
const PRE_LOGIN_PATHS = new Set([
  "/login",
  "/inscription",
  "/admin/login",
  "/parent/login",
  "/prof/login",
  "/driver/login",
  "/secretaire/login",
])

function isPreLoginPath(pathname: string | null): boolean {
  if (!pathname) return false
  if (PRE_LOGIN_PATHS.has(pathname)) return true
  return pathname.endsWith("/login")
}

/**
 * Fond plume verticale — toutes les pages après connexion (dashboard, admin, etc.)
 */
export function PortalThemeBackground() {
  const pathname = usePathname()

  if (isPreLoginPath(pathname)) {
    return null
  }

  return (
    <div className="portal-theme-bg pointer-events-none fixed inset-0 z-0" aria-hidden>
      <img
        src="/portal-feather-bg.png"
        alt=""
        className="portal-feather-img"
        decoding="async"
      />
      <div className="portal-theme-vignette absolute inset-0" aria-hidden />
    </div>
  )
}
