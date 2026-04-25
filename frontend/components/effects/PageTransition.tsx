"use client"

/**
 * Transitions désactivées au layout racine : framer-motion + App Router provoquait
 * parfois une page vide jusqu’au rechargement. Composant conservé pour compat imports.
 */
interface PageTransitionProps {
  children: React.ReactNode
}

export function PageTransition({ children }: PageTransitionProps) {
  return <>{children}</>
}
