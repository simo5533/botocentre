/**
 * Chat Header Component
 * 
 * Title, model badge, status, and actions
 */

"use client"

import { memo } from 'react'
import { Settings, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'

export interface ChatHeaderProps {
  title?: string
  model?: string
  status?: 'online' | 'offline' | 'thinking'
  onSettings?: () => void
  onClose?: () => void
  className?: string
}

export const ChatHeader = memo(function ChatHeader({
  title = 'Assistant IA',
  model = 'GPT-4',
  status = 'online',
  onSettings,
  onClose,
  className,
}: ChatHeaderProps) {
  const statusColors = {
    online: 'bg-emerald-500',
    offline: 'bg-slate-400',
    thinking: 'bg-amber-500 animate-pulse',
  }

  return (
    <div
      className={cn(
        'h-16 px-4 border-b border-emerald-500/20',
        'bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl',
        'flex items-center justify-between',
        className
      )}
    >
      <div className="flex items-center gap-3">
        <div className="relative">
          <div
            className={cn(
              'w-3 h-3 rounded-full',
              statusColors[status]
            )}
          />
        </div>
        <div>
          <h2 className="font-semibold text-slate-900 dark:text-white">{title}</h2>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              {model}
            </Badge>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {status === 'online' && 'En ligne'}
              {status === 'offline' && 'Hors ligne'}
              {status === 'thinking' && 'Réflexion...'}
            </span>
          </div>
        </div>
      </div>

          <div className="flex items-center gap-2">
            {onSettings && (
              <button
                onClick={onSettings}
                className="p-2 rounded-lg hover:bg-emerald-500/10 dark:hover:bg-emerald-500/20 transition-colors"
                aria-label="Settings"
              >
                <Settings className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </button>
            )}
        {onClose && (
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  )
})

