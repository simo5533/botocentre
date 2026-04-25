"use client"

/**
 * Page Transition Component - Premium Luxury
 * 
 * Features:
 * - Elegant fade/slide transitions
 * - Respects prefers-reduced-motion
 * - Smooth page changes
 */

import { motion, AnimatePresence } from 'framer-motion'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

interface PageTransitionProps {
  children: React.ReactNode
}

const transitionVariants = {
  initial: {
    opacity: 0,
    y: 20,
  },
  animate: {
    opacity: 1,
    y: 0,
  },
  exit: {
    opacity: 0,
    y: -20,
  },
}

export function PageTransition({ children }: PageTransitionProps) {
  const pathname = usePathname()
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mediaQuery.matches)

    const handleChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches)
    mediaQuery.addEventListener('change', handleChange)

    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  if (reducedMotion) {
    return <>{children}</>
  }

  return (
    <AnimatePresence initial={false} mode="sync">
      <motion.div
        key={pathname}
        variants={transitionVariants}
        initial="initial"
        animate="animate"
        exit="exit"
        transition={{
          duration: 0.22,
          ease: [0.4, 0, 0.2, 1],
        }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  )
}

