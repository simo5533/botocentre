/**
 * Assistant Main Panel Component
 * 
 * Main conversation area with: top bar, message timeline, composer
 */

"use client"

import { ReactNode } from "react"
import { motion } from "framer-motion"
import { Sparkles, Wifi, WifiOff } from "lucide-react"
import { cn } from "@/lib/utils"

export interface AssistantMainPanelProps {
  children?: ReactNode
  conversationTitle?: string
  isOnline?: boolean
  mode?: "text" | "voice-text" | "voice-voice"
  onModeChange?: (mode: "text" | "voice-text" | "voice-voice") => void
}

export function AssistantMainPanel({
  children,
  conversationTitle = "Nouvelle conversation",
  isOnline = true,
  mode = "text",
  onModeChange,
}: AssistantMainPanelProps) {
  return (
    <div className="h-full flex flex-col">
      {/* Top Bar */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="assistant-glass-elevated p-4 mb-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 assistant-text-accent" />
            <div>
              <h2 className="assistant-text-primary font-semibold">{conversationTitle}</h2>
              <div className="flex items-center gap-2 mt-1">
                {isOnline ? (
                  <>
                    <Wifi className="w-3 h-3 assistant-text-accent" />
                    <span className="assistant-text-muted text-xs">En ligne</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3 h-3 text-red-400" />
                    <span className="assistant-text-muted text-xs">Hors ligne</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Mode Toggle */}
          {onModeChange && (
            <div className="flex gap-2">
              {(["text", "voice-text", "voice-voice"] as const).map((m) => (
                <motion.button
                  key={m}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => onModeChange(m)}
                  className={cn(
                    "px-4 py-2 rounded-lg text-sm font-medium transition-all",
                    mode === m
                      ? "assistant-btn-primary"
                      : "bg-white/5 hover:bg-blue-500/10 border border-blue-500/20 assistant-text-secondary hover:assistant-text-accent"
                  )}
                >
                  {m === "text" && "Texte"}
                  {m === "voice-text" && "Voix→Texte"}
                  {m === "voice-voice" && "Voix→Voix"}
                </motion.button>
              ))}
            </div>
          )}
        </div>
      </motion.div>

      {/* Main Content */}
      <div className="flex-1 min-h-0">
        {children}
      </div>
    </div>
  )
}

