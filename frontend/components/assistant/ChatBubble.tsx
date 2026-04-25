/**
 * ChatBubble Component
 * 
 * Premium message bubble with animations
 */

"use client"

import { memo } from "react"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { Copy, Check, AlertCircle } from "lucide-react"
import { useState } from "react"

export interface ChatBubbleProps {
  message: string
  role: "user" | "assistant"
  timestamp?: Date
  isStreaming?: boolean
  error?: string
  onCopy?: () => void
  onRegenerate?: () => void
  className?: string
}

export const ChatBubble = memo(function ChatBubble({
  message,
  role,
  timestamp,
  isStreaming = false,
  error,
  onCopy,
  onRegenerate,
  className,
}: ChatBubbleProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(message)
    setCopied(true)
    onCopy?.()
    setTimeout(() => setCopied(false), 2000)
  }

  const isUser = role === "user"

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className={cn(
        "flex w-full",
        isUser ? "justify-end" : "justify-start",
        className
      )}
    >
      <div
        className={cn(
          "relative max-w-[80%] md:max-w-[70%] rounded-2xl px-4 py-3 group",
          isUser
            ? "bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-[0_0_20px_rgba(16,185,129,0.3)]"
            : error
            ? "bg-red-500/20 border border-red-500/50 assistant-text-primary"
            : "assistant-glass assistant-text-primary",
          isStreaming && "animate-pulse"
        )}
      >
        {/* Error icon */}
        {error && (
          <div className="flex items-start gap-2 mb-2">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-red-900">{error}</p>
              {onRegenerate && (
                <button
                  onClick={onRegenerate}
                  className="text-sm text-red-600 hover:text-red-700 underline mt-1"
                >
                  Réessayer
                </button>
              )}
            </div>
          </div>
        )}

        {/* Message content */}
        {!error && (
          <div className="prose prose-sm max-w-none">
            <p className="whitespace-pre-wrap break-words">{message}</p>
            {isStreaming && (
              <motion.span
                animate={{ opacity: [1, 0.3, 1] }}
                transition={{ duration: 1, repeat: Infinity }}
                className="inline-block w-2 h-4 bg-current ml-1"
              />
            )}
          </div>
        )}

        {/* Timestamp */}
        {timestamp && (
          <div
            className={cn(
              "text-xs mt-2",
              isUser ? "text-white/80" : "assistant-text-muted"
            )}
          >
            {timestamp.toLocaleTimeString("fr-FR", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </div>
        )}

        {/* Actions (assistant messages only) */}
        {!isUser && !error && (
          <div className="absolute -right-10 top-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={handleCopy}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 transition-colors assistant-glass"
              aria-label="Copier le message"
            >
              {copied ? (
                <Check className="w-4 h-4 assistant-text-accent" />
              ) : (
                <Copy className="w-4 h-4 assistant-text-secondary" />
              )}
            </button>
          </div>
        )}
      </div>
    </motion.div>
  )
})

