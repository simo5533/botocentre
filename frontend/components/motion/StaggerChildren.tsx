"use client"

import { motion, useReducedMotion, type Variants } from "framer-motion"
import type { ReactNode } from "react"

const EASE = [0.2, 0.8, 0.2, 1] as const

const container: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.045, delayChildren: 0.04 },
  },
}

const item: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: EASE },
  },
}

interface StaggerChildrenProps {
  children: ReactNode
  className?: string
  as?: "div" | "ul" | "section"
}

export function StaggerChildren({ children, className, as = "div" }: StaggerChildrenProps) {
  const reduceMotion = useReducedMotion()
  const Comp = motion[as]

  return (
    <Comp
      variants={reduceMotion ? undefined : container}
      initial={reduceMotion ? false : "hidden"}
      animate={reduceMotion ? undefined : "show"}
      className={className}
    >
      {children}
    </Comp>
  )
}

export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.div variants={reduceMotion ? undefined : item} className={className}>
      {children}
    </motion.div>
  )
}
