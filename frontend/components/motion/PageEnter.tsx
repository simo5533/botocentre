"use client"

import { motion, useReducedMotion } from "framer-motion"
import { usePathname } from "next/navigation"
import type { ReactNode } from "react"

interface PageEnterProps {
  children: ReactNode
  className?: string
}

/**
 * Entrée de page — rejouée à chaque changement de route (PC et mobile).
 *
 * La clé de route force le remontage du bloc animé : sans elle, React réutilise
 * le nœud et l'animation ne joue qu'au premier affichage.
 */
export function PageEnter({ children, className }: PageEnterProps) {
  const reduceMotion = useReducedMotion()
  const pathname = usePathname()

  return (
    <motion.div
      key={pathname}
      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? undefined : { opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.26, ease: [0.2, 0.8, 0.2, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  )
}
