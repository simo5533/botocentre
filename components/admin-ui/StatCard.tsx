/**
 * StatCard Component
 * 
 * Statistics card with icon, value, label, and optional delta
 * Supports subtle 3D tilt on hover (disabled on mobile and reduced motion)
 */

"use client"

import { motion, useMotionValue, useTransform } from 'framer-motion'
import { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { GlassCard } from './GlassCard'

interface StatCardProps {
  icon: LucideIcon
  value: string | number
  label: string
  delta?: {
    value: number
    label: string
    trend?: 'up' | 'down' | 'neutral'
  }
  iconColor?: string
  className?: string
}

export function StatCard({
  icon: Icon,
  value,
  label,
  delta,
  iconColor = 'text-emerald-600',
  className,
}: StatCardProps) {
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  
  const rotateX = useTransform(y, [-0.5, 0.5], [5, -5])
  const rotateY = useTransform(x, [-0.5, 0.5], [-5, 5])

  // Check for reduced motion preference
  const prefersReducedMotion = typeof window !== 'undefined' 
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches 
    : false

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768

  return (
    <motion.div
      className={cn('relative', className)}
      style={
        !prefersReducedMotion && !isMobile
          ? {
              rotateX,
              rotateY,
              transformStyle: 'preserve-3d',
            }
          : undefined
      }
      onMouseMove={(e) => {
        if (prefersReducedMotion || isMobile) return
        const rect = e.currentTarget.getBoundingClientRect()
        const centerX = rect.left + rect.width / 2
        const centerY = rect.top + rect.height / 2
        x.set((e.clientX - centerX) / rect.width)
        y.set((e.clientY - centerY) / rect.height)
      }}
      onMouseLeave={() => {
        x.set(0)
        y.set(0)
      }}
    >
      <GlassCard hover className="p-6 h-full">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-slate-600 mb-1">{label}</p>
            <p className="text-3xl font-bold text-slate-900">{value}</p>
            {delta && (
              <div className="mt-2 flex items-center gap-1">
                <span
                  className={cn(
                    'text-xs font-medium',
                    delta.trend === 'up' && 'text-emerald-600',
                    delta.trend === 'down' && 'text-red-600',
                    delta.trend === 'neutral' && 'text-slate-600'
                  )}
                >
                  {delta.trend === 'up' && '↑'}
                  {delta.trend === 'down' && '↓'}
                  {delta.trend === 'neutral' && '→'} {delta.value}
                </span>
                <span className="text-xs text-slate-500">{delta.label}</span>
              </div>
            )}
          </div>
          <div className={cn('p-3 rounded-lg bg-white/50', iconColor)}>
            <Icon className="w-6 h-6" />
          </div>
        </div>
      </GlassCard>
    </motion.div>
  )
}
