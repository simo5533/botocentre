/**
 * Message List Component
 * 
 * Virtualized message list with smooth scrolling
 */

"use client"

import { memo, useEffect, useRef } from 'react'
import { AnimatePresence } from 'framer-motion'
import { cn } from '@/lib/utils'
import { MessageBubble } from './MessageBubble'
import { ThinkingIndicator } from './ThinkingIndicator'
import { RetryButton } from './RetryButton'
import type { ChatMessage } from '@/lib/chat-pro/types'
import type { ToolResult } from './ToolResultCard'

export interface MessageListProps {
  messages: ChatMessage[]
  isThinking?: boolean
  toolResults?: Map<string, ToolResult[]>
  onCopy?: (messageId: string) => void
  onRegenerate?: (messageId: string) => void
  onPin?: (messageId: string) => void
  onFeedback?: (messageId: string, positive: boolean) => void
  onExplain?: (messageId: string) => void
  onRetry?: (messageId: string) => void
  retryingMessageId?: string | null
  className?: string
}

export const MessageList = memo(function MessageList({
  messages,
  isThinking = false,
  toolResults,
  onCopy,
  onRegenerate,
  onPin,
  onFeedback,
  onExplain,
  onRetry,
  retryingMessageId,
  className,
}: MessageListProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isThinking])

  if (messages.length === 0 && !isThinking) {
    return (
      <div className={cn('flex-1 flex items-center justify-center p-8', className)}>
        <div className="text-center">
          <div className="text-6xl mb-4">💬</div>
          <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
            Commencez une conversation
          </h3>
          <p className="text-slate-600 dark:text-slate-400">
            Posez une question ou choisissez un sujet ci-dessous
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className={cn('flex-1 overflow-y-auto p-4 space-y-4', className)}>
      <AnimatePresence>
        {messages.map((message) => {
          const isError = message.content.includes('erreur') || message.content.includes('Erreur')
          const isRetrying = retryingMessageId === message.id

          return (
            <div key={message.id} className="space-y-2">
              <MessageBubble
                message={message}
                toolResults={toolResults?.get(message.id)}
                onCopy={onCopy ? () => onCopy(message.id) : undefined}
                onRegenerate={onRegenerate ? () => onRegenerate(message.id) : undefined}
                onPin={onPin ? () => onPin(message.id) : undefined}
                onFeedback={
                  onFeedback
                    ? (positive) => onFeedback(message.id, positive)
                    : undefined
                }
                onExplain={onExplain ? () => onExplain(message.id) : undefined}
              />
              {isError && onRetry && (
                <div className="flex justify-end pr-4">
                  <RetryButton
                    onRetry={() => onRetry(message.id)}
                    isLoading={isRetrying}
                  />
                </div>
              )}
            </div>
          )
        })}
      </AnimatePresence>

      {isThinking && <ThinkingIndicator />}

      <div ref={messagesEndRef} />
    </div>
  )
})

