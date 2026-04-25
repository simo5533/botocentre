/**
 * Composer Component
 * 
 * Message input with send button
 */

"use client"

import { motion } from "framer-motion"
import { Send, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export interface ComposerProps {
  value: string
  onChange: (value: string) => void
  onSend: () => void
  isLoading?: boolean
  disabled?: boolean
  placeholder?: string
}

export function Composer({
  value,
  onChange,
  onSend,
  isLoading = false,
  disabled = false,
  placeholder = "Tapez votre message...",
}: ComposerProps) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      if (value.trim() && !isLoading && !disabled) {
        onSend()
      }
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="border-t border-white/10 p-4"
    >
      <div className="flex gap-2">
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled || isLoading}
          className={cn(
            "flex-1 min-h-[60px] max-h-[200px] px-4 py-3 rounded-xl",
            "bg-white/5 border border-white/10",
            "focus:border-purple-400/50 focus:ring-2 focus:ring-purple-400/20",
            "outline-none resize-none",
            "assistant-text-primary placeholder:assistant-text-muted",
            "disabled:opacity-50 disabled:cursor-not-allowed"
          )}
        />
        <Button
          onClick={onSend}
          disabled={!value.trim() || isLoading || disabled}
          className={cn(
            "h-[60px] px-6 rounded-xl",
            "assistant-btn-primary",
            "disabled:opacity-50 disabled:cursor-not-allowed"
          )}
        >
          {isLoading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Send className="w-5 h-5" />
          )}
        </Button>
      </div>
      <p className="assistant-text-muted text-xs mt-2 text-center">
        Appuyez sur Entrée pour envoyer, Shift+Entrée pour une nouvelle ligne
      </p>
    </motion.div>
  )
}

