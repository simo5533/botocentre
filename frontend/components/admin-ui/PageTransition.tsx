/**
 * Pas d’animation sur changement de route : avec l’App Router, un fade (opacity 0)
 * pouvait laisser la zone vide sans rechargement.
 */
interface PageTransitionProps {
  children: React.ReactNode
}

export function PageTransition({ children }: PageTransitionProps) {
  return <>{children}</>
}
