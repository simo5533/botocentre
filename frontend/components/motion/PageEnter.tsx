"use client"

import { motion, useReducedMotion } from "framer-motion"
import type { ReactNode } from "react"

interface PageEnterProps {
  children: ReactNode
  className?: string
}

/** Entrée de page légère (compatible mobile, respecte prefers-reduced-motion). */
export function PageEnter({ children, className }: PageEnterProps) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? undefined : { opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.18, ease: [0.2, 0.8, 0.2, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  )
}
