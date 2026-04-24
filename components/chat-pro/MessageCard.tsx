/**
 * Message Card Component
 * 
 * Rich cards inside messages (attestation, calendar, document)
 */

"use client"

import { memo } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'
import { FileText, Calendar, CheckCircle, Clock } from 'lucide-react'

export interface MessageCardProps {
  type: 'attestation' | 'calendar' | 'document'
  title: string
  description?: string
  status?: string
  date?: string
  onClick?: () => void
  className?: string
}

export const MessageCard = memo(function MessageCard({
  type,
  title,
  description,
  status,
  date,
  onClick,
  className,
}: MessageCardProps) {
  const icons = {
    attestation: FileText,
    calendar: Calendar,
    document: FileText,
  }

  const Icon = icons[type]

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn(
        'rounded-xl p-4 border border-emerald-500/20',
        'bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl',
        'shadow-md shadow-emerald-500/5',
        'transition-all duration-300',
        onClick && 'cursor-pointer hover:border-emerald-500/40 hover:shadow-lg hover:shadow-emerald-500/10',
        className
      )}
      onClick={onClick}
    >
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-lg bg-emerald-500/10 flex-shrink-0">
          <Icon className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-semibold text-slate-900 dark:text-white mb-1">
            {title}
          </h4>
          {description && (
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">
              {description}
            </p>
          )}
          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            {status && (
              <div className="flex items-center gap-1">
                {status === 'completed' ? (
                  <CheckCircle className="w-3 h-3 text-emerald-500" />
                ) : (
                  <Clock className="w-3 h-3 text-amber-500" />
                )}
                <span className="capitalize">{status}</span>
              </div>
            )}
            {date && <span>{date}</span>}
          </div>
        </div>
      </div>
    </motion.div>
  )
})

