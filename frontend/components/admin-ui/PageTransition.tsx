"use client"

import { PageEnter } from "@/frontend/components/motion/PageEnter"

interface PageTransitionProps {
  children: React.ReactNode
}

/** Animation d’entrée douce (y + opacity partielle, jamais opacity 0 total). */
export function PageTransition({ children }: PageTransitionProps) {
  return <PageEnter>{children}</PageEnter>
}
