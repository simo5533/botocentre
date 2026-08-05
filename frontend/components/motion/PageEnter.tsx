"use client"

import { motion, useReducedMotion } from "framer-motion"
import { usePathname } from "next/navigation"
import type { ReactNode } from "react"

interface PageEnterProps {
  children: ReactNode
  className?: string
}

/**
 * Transition de page — zoom d'entrée rejoué à chaque changement de route.
 *
 * La clé de route force le remontage du bloc animé : sans elle, React réutilise
 * le nœud et l'animation ne joue qu'au premier affichage.
 * Le léger dépassement d'échelle donne l'effet zoom / dézoom au changement.
 */
export function PageEnter({ children, className }: PageEnterProps) {
  const reduceMotion = useReducedMotion()
  const pathname = usePathname()

  return (
    <motion.div
      key={pathname}
      initial={reduceMotion ? false : { opacity: 0, scale: 0.955, y: 10 }}
      animate={{ opacity: 1, scale: reduceMotion ? 1 : [0.955, 1.012, 1], y: 0 }}
      exit={reduceMotion ? undefined : { opacity: 0, scale: 1.03 }}
      transition={{
        duration: reduceMotion ? 0 : 0.45,
        ease: [0.22, 1, 0.36, 1],
        scale: { times: [0, 0.62, 1], duration: reduceMotion ? 0 : 0.52 },
      }}
      style={{ transformOrigin: "50% 12%", willChange: "transform, opacity" }}
      className={className}
    >
      {children}
    </motion.div>
  )
}
