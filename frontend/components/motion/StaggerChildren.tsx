"use client"

import { motion, type Variants } from "framer-motion"
import type { ReactNode } from "react"

const container: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.04 },
  },
}

const item: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] },
  },
}

interface StaggerChildrenProps {
  children: ReactNode
  className?: string
  as?: "div" | "ul" | "section"
}

export function StaggerChildren({ children, className, as = "div" }: StaggerChildrenProps) {
  const Comp = motion[as]
  return (
    <Comp
      variants={container}
      initial="hidden"
      animate="show"
      className={className}
    >
      {children}
    </Comp>
  )
}

export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div variants={item} className={className}>
      {children}
    </motion.div>
  )
}
