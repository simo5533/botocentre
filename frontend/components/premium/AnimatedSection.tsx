"use client"

import { motion, useReducedMotion } from "framer-motion"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

const EASE = [0.2, 0.8, 0.2, 1] as const

type AnimatedSectionProps = {
  children: ReactNode
  className?: string
  /** Décalage d'entrée en secondes */
  delay?: number
  as?: "div" | "section" | "ul"
}

/** Entrée de section courte — premier viewport uniquement. */
export function AnimatedSection({
  children,
  className,
  delay = 0,
  as = "div",
}: AnimatedSectionProps) {
  const reduceMotion = useReducedMotion()
  const Comp = motion[as]

  return (
    <Comp
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.28, delay: reduceMotion ? 0 : delay, ease: EASE }}
    >
      {children}
    </Comp>
  )
}

type StaggerRootProps = {
  children: ReactNode
  className?: string
  as?: "div" | "section" | "ul"
}

export function StaggerRoot({ children, className, as = "div" }: StaggerRootProps) {
  const reduceMotion = useReducedMotion()
  const Comp = motion[as]

  return (
    <Comp
      className={className}
      variants={{
        hidden: {},
        visible: {
          transition: reduceMotion
            ? {}
            : { staggerChildren: 0.045, delayChildren: 0.04 },
        },
      }}
      initial="hidden"
      animate="visible"
    >
      {children}
    </Comp>
  )
}

export function StaggerChild({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.div
      className={cn("min-w-0", className)}
      variants={{
        hidden: reduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.28, ease: EASE },
        },
      }}
    >
      {children}
    </motion.div>
  )
}
