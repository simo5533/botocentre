/**
 * Cinematic Background Component
 * 
 * Premium background with gradient mesh, noise, and orbit lines
 */

"use client"

import { memo, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'
import { shouldEnableAdvancedEffects } from '@/lib/chat-pro/featureFlags'

export interface CinematicBackgroundProps {
  className?: string
}

export const CinematicBackground = memo(function CinematicBackground({
  className,
}: CinematicBackgroundProps) {
  const enableEffects = shouldEnableAdvancedEffects()
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })

  useEffect(() => {
    if (!enableEffects) return

    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({
        x: (e.clientX / window.innerWidth - 0.5) * 20,
        y: (e.clientY / window.innerHeight - 0.5) * 20,
      })
    }

    window.addEventListener('mousemove', handleMouseMove)
    return () => window.removeEventListener('mousemove', handleMouseMove)
  }, [enableEffects])

  return (
    <div className={cn('absolute inset-0 overflow-hidden pointer-events-none', className)}>
      {/* Dark Space Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950/30" />

      {/* Radial Gradient Mesh */}
      <div
        className="absolute inset-0 opacity-40"
        style={{
          background: `
            radial-gradient(circle at ${50 + mousePosition.x}% ${50 + mousePosition.y}%, rgba(16, 185, 129, 0.2) 0%, transparent 50%),
            radial-gradient(circle at ${30 - mousePosition.x}% ${70 + mousePosition.y}%, rgba(16, 185, 129, 0.1) 0%, transparent 50%),
            radial-gradient(circle at ${70 + mousePosition.x}% ${30 - mousePosition.y}%, rgba(16, 185, 129, 0.15) 0%, transparent 50%)
          `,
        }}
      />

      {/* Noise Overlay */}
      {enableEffects && (
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
          }}
        />
      )}

      {/* Orbit Lines / Contour Lines */}
      {enableEffects && (
        <svg className="absolute inset-0 w-full h-full opacity-20">
          {[...Array(4)].map((_, i) => (
            <motion.ellipse
              key={i}
              cx="50%"
              cy="50%"
              rx={`${25 + i * 8}%`}
              ry={`${15 + i * 6}%`}
              fill="none"
              stroke="rgba(16, 185, 129, 0.4)"
              strokeWidth="0.5"
              animate={{
                rotate: [0, 360],
              }}
              transition={{
                duration: 25 + i * 15,
                repeat: Infinity,
                ease: 'linear',
              }}
            />
          ))}
        </svg>
      )}

      {/* Subtle Particles (very light) */}
      {enableEffects && (
        <div className="absolute inset-0">
          {[...Array(20)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-1 h-1 rounded-full bg-emerald-400/30"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
              }}
              animate={{
                opacity: [0.2, 0.6, 0.2],
                scale: [1, 1.5, 1],
              }}
              transition={{
                duration: 3 + Math.random() * 2,
                repeat: Infinity,
                delay: Math.random() * 2,
                ease: 'easeInOut',
              }}
            />
          ))}
        </div>
      )}

      {/* Parallax Shift on Hover */}
      {enableEffects && (
        <motion.div
          className="absolute inset-0"
          animate={{
            x: mousePosition.x * 0.5,
            y: mousePosition.y * 0.5,
          }}
          transition={{
            type: 'spring',
            stiffness: 50,
            damping: 20,
          }}
        >
          <div className="absolute inset-0 opacity-10">
            <div
              className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full bg-emerald-500 blur-3xl"
              style={{
                transform: 'translate(-50%, -50%)',
              }}
            />
            <div
              className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-emerald-400 blur-3xl"
              style={{
                transform: 'translate(50%, 50%)',
              }}
            />
          </div>
        </motion.div>
      )}
    </div>
  )
})

