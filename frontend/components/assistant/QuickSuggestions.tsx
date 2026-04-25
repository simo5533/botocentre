/**
 * QuickSuggestions Component
 * 
 * Displays quick action suggestions as chips
 */

"use client"

import { motion } from "framer-motion"
import { Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"

export interface QuickSuggestionsProps {
  suggestions: string[]
  onSelect: (suggestion: string) => void
  disabled?: boolean
  className?: string
}

export function QuickSuggestions({
  suggestions,
  onSelect,
  disabled = false,
  className,
}: QuickSuggestionsProps) {
  if (suggestions.length === 0) return null

  return (
    <div className={cn("w-full space-y-3", className)}>
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
        <Sparkles className="w-4 h-4 text-blue-500" />
        <span>Questions rapides :</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        {suggestions.slice(0, 4).map((suggestion, idx) => (
          <motion.button
            key={idx}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + idx * 0.05 }}
            whileHover={{ scale: disabled ? 1 : 1.02 }}
            whileTap={{ scale: disabled ? 1 : 0.98 }}
            onClick={() => !disabled && onSelect(suggestion)}
            disabled={disabled}
            className={cn(
              "px-4 py-3 text-left text-sm rounded-xl",
              "bg-blue-50 hover:bg-blue-100",
              "border border-blue-200 hover:border-blue-300",
              "text-slate-700 hover:text-blue-700",
              "transition-all",
              "disabled:opacity-50 disabled:cursor-not-allowed",
              "focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
            )}
          >
            {suggestion}
          </motion.button>
        ))}
      </div>
    </div>
  )
}

