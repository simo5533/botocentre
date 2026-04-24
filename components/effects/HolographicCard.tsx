"use client"

/**
 * Holographic Glass Card Component - Premium Luxury
 * 
 * Features:
 * - Specular highlight that moves with cursor
 * - Border shimmer effect
 * - Micro-reflection effect
 * - 3D tilt on hover
 * - Respects prefers-reduced-motion
 */

import { useRef, useState, useEffect } from 'react'
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { cn } from '@/lib/utils'

interface HolographicCardProps {
  children: React.ReactNode
  className?: string
  intensity?: 'low' | 'medium' | 'high'
  enableTilt?: boolean
  enableShimmer?: boolean
}

export function HolographicCard({
  children,
  className,
  intensity = 'medium',
  enableTilt = true,
  enableShimmer = true,
}: HolographicCardProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [isHovered, setIsHovered] = useState(false)

  // Mouse tracking
  const mouseX = useMotionValue(0)
  const mouseY = useMotionValue(0)
  const rotateX = useMotionValue(0)
  const rotateY = useMotionValue(0)

  // Smooth springs
  const smoothRotateX = useSpring(rotateX, { stiffness: 300, damping: 30 })
  const smoothRotateY = useSpring(rotateY, { stiffness: 300, damping: 30 })

  // Transform for highlight position
  const highlightX = useTransform(smoothRotateX, [-10, 10], [0, 100])
  const highlightY = useTransform(smoothRotateY, [-10, 10], [0, 100])

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mediaQuery.matches)

    const handleChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches)
    mediaQuery.addEventListener('change', handleChange)

    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || !enableTilt || !cardRef.current) return

    const rect = cardRef.current.getBoundingClientRect()
    const centerX = rect.left + rect.width / 2
    const centerY = rect.top + rect.height / 2

    const x = e.clientX - centerX
    const y = e.clientY - centerY

    const intensityMap = { low: 3, medium: 5, high: 8 }
    const maxTilt = intensityMap[intensity]

    rotateX.set((y / rect.height) * maxTilt)
    rotateY.set((x / rect.width) * -maxTilt)
    mouseX.set(e.clientX - rect.left)
    mouseY.set(e.clientY - rect.top)
  }

  const handleMouseLeave = () => {
    if (reducedMotion) return
    rotateX.set(0)
    rotateY.set(0)
    setIsHovered(false)
  }

  const handleMouseEnter = () => {
    setIsHovered(true)
  }

  return (
    <motion.div
      ref={cardRef}
      className={cn(
        'relative group',
        'bg-white/70 dark:bg-slate-900/70',
        'backdrop-blur-xl',
        'border border-white/20 dark:border-slate-700/50',
        'rounded-2xl',
        'shadow-xl',
        'overflow-hidden',
        className
      )}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onMouseEnter={handleMouseEnter}
      style={{
        transformStyle: 'preserve-3d',
        rotateX: reducedMotion || !enableTilt ? 0 : smoothRotateX,
        rotateY: reducedMotion || !enableTilt ? 0 : smoothRotateY,
      }}
    >
      {/* Specular Highlight */}
      {!reducedMotion && (
        <motion.div
          className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{
            background: `radial-gradient(
              circle at ${highlightX}% ${highlightY}%,
              rgba(255, 255, 255, 0.4) 0%,
              transparent 50%
            )`,
            mixBlendMode: 'overlay',
          }}
        />
      )}

      {/* Border Shimmer */}
      {enableShimmer && !reducedMotion && isHovered && (
        <motion.div
          className="absolute inset-0 pointer-events-none rounded-2xl"
          style={{
            background: `linear-gradient(
              90deg,
              transparent,
              rgba(16, 185, 129, 0.3),
              transparent
            )`,
            backgroundSize: '200% 100%',
            maskImage: 'linear-gradient(#000, #000), linear-gradient(#000, #000)',
            maskComposite: 'subtract',
            WebkitMaskComposite: 'xor',
            maskClip: 'padding-box, border-box',
          }}
          animate={{
            backgroundPosition: ['0% 0%', '200% 0%'],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: 'linear',
          }}
        />
      )}

      {/* Micro-reflection */}
      {!reducedMotion && (
        <div
          className="absolute inset-0 pointer-events-none opacity-20"
          style={{
            background: `linear-gradient(
              135deg,
              rgba(255, 255, 255, 0.1) 0%,
              transparent 50%,
              rgba(0, 0, 0, 0.05) 100%
            )`,
          }}
        />
      )}

      {/* Content */}
      <div className="relative z-10">{children}</div>
    </motion.div>
  )
}

