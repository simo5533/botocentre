/**
 * Message Bubble Component
 * 
 * Premium message bubble with rich content support
 */

"use client"

import { memo } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'
import { Copy, RefreshCw, Pin, ThumbsUp, ThumbsDown, HelpCircle } from 'lucide-react'
import type { ChatMessage } from '@/lib/chat-pro/types'
import { shouldEnableAdvancedEffects } from '@/lib/chat-pro/featureFlags'
import { ToolResultCard } from './ToolResultCard'
import { SourcesPanel } from './SourcesPanel'
import type { ToolResult } from './ToolResultCard'

export interface MessageBubbleProps {
  message: ChatMessage
  toolResults?: ToolResult[]
  onCopy?: () => void
  onRegenerate?: () => void
  onPin?: () => void
  onFeedback?: (positive: boolean) => void
  onExplain?: () => void
  className?: string
}

export const MessageBubble = memo(function MessageBubble({
  message,
  toolResults,
  onCopy,
  onRegenerate,
  onPin,
  onFeedback,
  onExplain,
  className,
}: MessageBubbleProps) {
  const isUser = message.role === 'user'
  const enableEffects = shouldEnableAdvancedEffects()

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn('group relative', className)}
    >
      <div
        className={cn(
          'relative rounded-2xl p-4 shadow-lg',
          'backdrop-blur-xl transition-all duration-300',
          isUser
            ? 'bg-gradient-to-br from-emerald-500 to-emerald-600 text-white ml-auto max-w-[85%] shadow-emerald-500/30'
            : 'bg-white/80 dark:bg-slate-900/80 text-slate-900 dark:text-white mr-auto max-w-[85%]',
          'border border-emerald-500/30',
          enableEffects && 'hover:shadow-xl hover:border-emerald-500/50',
          // Subtle border gradient
          !isUser && enableEffects && 'hover:shadow-emerald-500/10'
        )}
        style={
          !isUser && enableEffects
            ? {
                background:
                  'linear-gradient(135deg, rgba(255, 255, 255, 0.8) 0%, rgba(255, 255, 255, 0.7) 100%)',
                borderImage: 'linear-gradient(135deg, rgba(16, 185, 129, 0.3), rgba(16, 185, 129, 0.1)) 1',
              }
            : undefined
        }
      >
        {/* Content */}
        <div className="prose prose-sm dark:prose-invert max-w-none">
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>

        {/* Tool Results */}
        {toolResults && toolResults.length > 0 && (
          <div className="mt-4 pt-4 border-t border-emerald-500/20 space-y-2">
            {toolResults.map((result, i) => (
              <ToolResultCard key={i} result={result} />
            ))}
          </div>
        )}

        {/* Citations / Sources */}
        {message.metadata?.citations && message.metadata.citations.length > 0 && (
          <div className="mt-4">
            <SourcesPanel citations={message.metadata.citations} />
          </div>
        )}

        {/* Actions (show on hover) */}
        {!isUser && (
          <div
            className={cn(
              'absolute -right-2 top-2 flex gap-1 opacity-0 group-hover:opacity-100',
              'transition-opacity duration-200 bg-white dark:bg-slate-800 rounded-lg p-1 shadow-lg',
              'border border-emerald-500/20'
            )}
          >
            {onCopy && (
              <button
                onClick={onCopy}
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                aria-label="Copy"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            )}
            {onRegenerate && (
              <button
                onClick={onRegenerate}
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                aria-label="Regenerate"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            )}
            {onPin && (
              <button
                onClick={onPin}
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                aria-label="Pin"
              >
                <Pin className="w-3.5 h-3.5" />
              </button>
            )}
            {onFeedback && (
              <>
                <button
                  onClick={() => onFeedback(true)}
                  className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                  aria-label="Like"
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => onFeedback(false)}
                  className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                  aria-label="Dislike"
                >
                  <ThumbsDown className="w-3.5 h-3.5" />
                </button>
              </>
            )}
            {onExplain && (
              <button
                onClick={onExplain}
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                aria-label="Explain"
              >
                <HelpCircle className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Timestamp */}
        <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          {message.timestamp.toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </div>
      </div>
    </motion.div>
  )
})

