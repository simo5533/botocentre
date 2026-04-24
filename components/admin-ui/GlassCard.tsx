/**
 * GlassCard Component
 * 
 * Glassmorphism card with backdrop blur and subtle border
 */

"use client"

import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

interface GlassCardProps {
  children: React.ReactNode
  className?: string
  hover?: boolean
}

export function GlassCard({ children, className, hover = false }: GlassCardProps) {
  const MotionDiv = motion.div

  return (
    <MotionDiv
      className={cn(
        'bg-white/60 backdrop-blur-xl border border-white/30 rounded-lg shadow-lg',
        hover && 'transition-all duration-300 hover:bg-white/70 hover:shadow-xl',
        className
      )}
      whileHover={hover ? { y: -2 } : undefined}
      transition={{ duration: 0.2 }}
    >
      {children}
    </MotionDiv>
  )
}
