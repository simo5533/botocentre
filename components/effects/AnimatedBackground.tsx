"use client"

/**
 * Animated Background Component - Premium Luxury
 * 
 * Features:
 * - Gradient mesh / aurora effect
 * - Subtle noise overlay
 * - Parallax layers reacting to cursor
 * - Optional particles (very light)
 * - Respects prefers-reduced-motion
 */

import { useEffect, useRef, useState } from 'react'
import { motion, useMotionValue, useSpring } from 'framer-motion'

interface AnimatedBackgroundProps {
  intensity?: 'low' | 'medium' | 'high'
  enableParticles?: boolean
  className?: string
}

export function AnimatedBackground({
  intensity = 'medium',
  enableParticles = false,
  className = '',
}: AnimatedBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })
  const [reducedMotion, setReducedMotion] = useState(false)

  // Smooth mouse tracking
  const mouseX = useMotionValue(0)
  const mouseY = useMotionValue(0)
  const smoothX = useSpring(mouseX, { stiffness: 50, damping: 20 })
  const smoothY = useSpring(mouseY, { stiffness: 50, damping: 20 })

  useEffect(() => {
    // Check for reduced motion preference
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mediaQuery.matches)

    const handleChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches)
    mediaQuery.addEventListener('change', handleChange)

    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  useEffect(() => {
    if (reducedMotion) return

    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return

      const rect = containerRef.current.getBoundingClientRect()
      const x = (e.clientX - rect.left) / rect.width
      const y = (e.clientY - rect.top) / rect.height

      mouseX.set(x)
      mouseY.set(y)
      setMousePosition({ x, y })
    }

    window.addEventListener('mousemove', handleMouseMove)
    return () => window.removeEventListener('mousemove', handleMouseMove)
  }, [reducedMotion, mouseX, mouseY])

  // Intensity multipliers
  const intensityMap = {
    low: { parallax: 0.3, noise: 0.5, particles: 0.3 },
    medium: { parallax: 0.5, noise: 0.7, particles: 0.5 },
    high: { parallax: 0.8, noise: 1, particles: 0.8 },
  }

  const multipliers = intensityMap[intensity]

  return (
    <div
      ref={containerRef}
      className={`fixed inset-0 -z-10 overflow-hidden ${className}`}
      aria-hidden="true"
    >
      {/* Gradient Mesh / Aurora Effect */}
      <motion.div
        className="absolute inset-0 opacity-30"
        style={{
          background: `
            radial-gradient(
              circle at ${smoothX.get() * 100}% ${smoothY.get() * 100}%,
              rgba(16, 185, 129, 0.15) 0%,
              transparent 50%
            ),
            radial-gradient(
              circle at ${(1 - smoothX.get()) * 100}% ${(1 - smoothY.get()) * 100}%,
              rgba(52, 211, 153, 0.1) 0%,
              transparent 50%
            ),
            linear-gradient(135deg, #F8FAFC 0%, #ECFDF3 50%, #F0FDF4 100%)
          `,
        }}
        animate={
          reducedMotion
            ? {}
            : {
                backgroundPosition: [
                  `${mousePosition.x * 20 * multipliers.parallax}px ${mousePosition.y * 20 * multipliers.parallax}px`,
                ],
              }
        }
        transition={{ duration: 0, ease: 'linear' }}
      />

      {/* Subtle Noise Overlay */}
      {!reducedMotion && (
        <div
          className="absolute inset-0 opacity-[0.03] mix-blend-overlay"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
            backgroundSize: '200px 200px',
          }}
        />
      )}

      {/* Optional Particles (very light) */}
      {enableParticles && !reducedMotion && (
        <ParticlesLayer count={20} intensity={multipliers.particles} />
      )}
    </div>
  )
}

function ParticlesLayer({ count, intensity }: { count: number; intensity: number }) {
  return (
    <div className="absolute inset-0">
      {Array.from({ length: count }).map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-1 h-1 bg-emerald-400/20 rounded-full"
          style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
          }}
          animate={{
            y: [0, -30 * intensity, 0],
            opacity: [0.2, 0.5 * intensity, 0.2],
            scale: [1, 1.5 * intensity, 1],
          }}
          transition={{
            duration: 3 + Math.random() * 2,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: Math.random() * 2,
          }}
        />
      ))}
    </div>
  )
}

