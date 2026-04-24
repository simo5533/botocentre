/**
 * KPI Card Component
 * 
 * Luxury KPI card with glassmorphism and animations
 */

"use client"

import { motion } from 'framer-motion'
import { LucideIcon } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface KPICardProps {
  title: string
  value: string | number
  change?: {
    value: number
    label: string
    trend: 'up' | 'down' | 'neutral'
  }
  icon: LucideIcon
  iconColor?: string
  description?: string
  className?: string
}

export function KPICard({
  title,
  value,
  change,
  icon: Icon,
  iconColor = 'text-emerald-600',
  description,
  className,
}: KPICardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      whileHover={{ y: -2 }}
    >
      <Card className={cn('relative overflow-hidden border-slate-200/50 bg-white/80 backdrop-blur-sm', className)}>
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-50/50 via-transparent to-transparent opacity-50" />
        
        <CardContent className="relative p-6">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <p className="text-sm font-medium text-slate-600 mb-1">{title}</p>
              <p className="text-3xl font-bold text-slate-900 mb-2">{value}</p>
              {change && (
                <div className="flex items-center gap-1">
                  <span
                    className={cn(
                      'text-xs font-medium',
                      change.trend === 'up' && 'text-emerald-600',
                      change.trend === 'down' && 'text-red-600',
                      change.trend === 'neutral' && 'text-slate-600'
                    )}
                  >
                    {change.trend === 'up' && '↑'} {change.trend === 'down' && '↓'}{' '}
                    {change.value}%
                  </span>
                  <span className="text-xs text-slate-500">{change.label}</span>
                </div>
              )}
              {description && (
                <p className="text-xs text-slate-500 mt-2">{description}</p>
              )}
            </div>
            <div className={cn('p-3 rounded-lg bg-emerald-50', iconColor)}>
              <Icon className="w-6 h-6" />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

