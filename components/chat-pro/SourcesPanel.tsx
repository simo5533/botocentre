/**
 * Sources Panel Component
 * 
 * Displays RAG citations and sources
 */

"use client"

import { memo } from 'react'
import { motion } from 'framer-motion'
import { ExternalLink, FileText } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Citation } from '@/lib/chat-pro/types'

export interface SourcesPanelProps {
  citations: Citation[]
  className?: string
}

export const SourcesPanel = memo(function SourcesPanel({
  citations,
  className,
}: SourcesPanelProps) {
  if (citations.length === 0) {
    return null
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        'rounded-xl p-4 border border-emerald-500/20',
        'bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl',
        'shadow-md shadow-emerald-500/5',
        className
      )}
    >
      <div className="flex items-center gap-2 mb-3">
        <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
        <h3 className="font-semibold text-slate-900 dark:text-white text-sm">
          Sources ({citations.length})
        </h3>
      </div>
      <div className="space-y-2">
        {citations.map((citation) => (
          <a
            key={citation.id}
            href={citation.url || '#'}
            target="_blank"
            rel="noopener noreferrer"
            className="block p-2 rounded-lg hover:bg-emerald-500/10 transition-colors group"
          >
            <div className="flex items-start gap-2">
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                  {citation.title}
                </div>
                {citation.snippet && (
                  <div className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">
                    {citation.snippet}
                  </div>
                )}
                {citation.source && (
                  <div className="text-xs text-slate-500 dark:text-slate-500 mt-1">
                    {citation.source}
                  </div>
                )}
              </div>
              <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors flex-shrink-0" />
            </div>
          </a>
        ))}
      </div>
    </motion.div>
  )
})

