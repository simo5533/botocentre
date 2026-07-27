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
  "/motion-botoschool",
  "/social-botoschool",
])

function isPreLoginPath(pathname: string | null): boolean {
  if (!pathname) return false
  if (PRE_LOGIN_PATHS.has(pathname)) return true
  if (pathname.startsWith("/motion-botoschool") || pathname.startsWith("/social-botoschool") || pathname.startsWith("/reels-botoschool")) return true
  return pathname.endsWith("/login")
}

/**
 * Fond portail connecté — dégradé bleu clair uniquement (plumes sur bannière, sidebar, cards).
 */
export function PortalThemeBackground() {
  const pathname = usePathname()

  if (isPreLoginPath(pathname)) {
    return null
  }

  return (
    <div
      data-visual-lock="background"
      className="portal-theme-bg pointer-events-none fixed inset-0 z-0"
      aria-hidden
    />
  )
}
