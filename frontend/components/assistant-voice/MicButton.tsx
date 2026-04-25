/**
 * Mic Button Component
 * 
 * Large neon microphone button with click-to-talk toggle
 */

"use client"

import { memo } from "react"
import { motion } from "framer-motion"
import { Mic, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import type { VoiceState } from "@/lib/voice/stateMachine"

export interface MicButtonProps {
  state: VoiceState
  onClick: () => void
  disabled?: boolean
  className?: string
}

export const MicButton = memo(function MicButton({
  state,
  onClick,
  disabled = false,
  className,
}: MicButtonProps) {
  const isActive = state === "listening"
  const isProcessing = state === "transcribing" || state === "thinking"

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.stopPropagation()
    
    console.log("[MicButton] Click event:", { disabled, hasOnClick: !!onClick, state })
    
    // Allow clicks in all states except when explicitly disabled
    // User can stop listening, stop speaking, or start new interaction
    if (disabled) {
      console.log("[MicButton] Button is disabled, ignoring click")
      return
    }
    
    if (!onClick) {
      console.error("[MicButton] No onClick handler provided!")
      return
    }
    
    console.log("[MicButton] Calling onClick handler...")
    onClick()
  }

  return (
    <motion.button
      type="button"
      onClick={handleClick}
      disabled={disabled}
      aria-label="Microphone"
      className={cn(
        "relative w-24 h-24 rounded-full",
        "flex items-center justify-center",
        "transition-all duration-300",
        "cursor-pointer",
        "focus:outline-none focus:ring-2 focus:ring-[#72bf6a] focus:ring-offset-2 focus:ring-offset-black",
        isActive
          ? "bg-red-500/20 border-2 border-red-500/50 shadow-[0_0_50px_rgba(239,68,68,0.6)]"
          : "bg-[#5bb450]/20 border-2 border-[#72bf6a]/50 shadow-[0_0_30px_rgba(91,180,80,0.5)]",
        "hover:scale-110 active:scale-95",
        "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100",
        className
      )}
      whileHover={{ scale: disabled ? 1 : 1.1 }}
      whileTap={{ scale: disabled ? 1 : 0.95 }}
      animate={
        isActive
          ? {
              boxShadow: [
                "0 0 30px rgba(239, 68, 68, 0.6)",
                "0 0 50px rgba(239, 68, 68, 0.8)",
                "0 0 30px rgba(239, 68, 68, 0.6)",
              ],
            }
          : {}
      }
      transition={{
        duration: 1.5,
        repeat: isActive ? Infinity : 0,
        ease: "easeInOut",
      }}
    >
      {/* Inner glow */}
      <div
        className={cn(
          "absolute inset-2 rounded-full",
          isActive ? "bg-red-500/30" : "bg-[#5bb450]/30"
        )}
      />

      {/* Icon */}
      {isProcessing ? (
        <Loader2 className="w-10 h-10 text-white animate-spin relative z-10" />
      ) : (
        <Mic className={cn("w-10 h-10 relative z-10", isActive ? "text-red-400" : "text-[#72bf6a]")} />
      )}

      {/* Pulse ring when active */}
      {isActive && (
        <motion.div
          className="absolute inset-0 rounded-full border-2 border-red-400/50"
          animate={{
            scale: [1, 1.5, 1],
            opacity: [1, 0, 1],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "easeOut",
          }}
        />
      )}
    </motion.button>
  )
})

