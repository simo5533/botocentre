"use client"

import { motion, useReducedMotion } from "framer-motion"
import type { KeyboardEvent, ReactNode } from "react"
import { cn } from "@/lib/utils"

type PremiumCardProps = {
  children: ReactNode
  className?: string
  interactive?: boolean
  shine?: boolean
  ai?: boolean
  onClick?: () => void
  role?: string
  tabIndex?: number
  onKeyDown?: (e: KeyboardEvent) => void
}

/**
 * Carte premium — profondeur, reflet discret, lift léger si interactive.
 */
export function PremiumCard({
  children,
  className,
  interactive = false,
  shine = false,
  ai = false,
  onClick,
  role,
  tabIndex,
  onKeyDown,
}: PremiumCardProps) {
  const reduceMotion = useReducedMotion()

  const classes = cn(
    "bs-card-premium",
    interactive && "cursor-pointer",
    shine && "bs-shine",
    ai && "bs-glow-ai",
    className,
  )

  if (!interactive || reduceMotion) {
    return (
      <div className={classes} onClick={onClick} role={role} tabIndex={tabIndex} onKeyDown={onKeyDown}>
        {children}
      </div>
    )
  }

  return (
    <motion.div
      className={classes}
      initial={false}
      whileHover={{ y: -3, transition: { duration: 0.2, ease: [0.2, 0.8, 0.2, 1] } }}
      whileTap={{ scale: 0.985 }}
      onClick={onClick}
      role={role}
      tabIndex={tabIndex}
      onKeyDown={onKeyDown}
    >
      {children}
    </motion.div>
  )
}
