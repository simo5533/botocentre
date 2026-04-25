/**
 * Robot Orb Component
 * 
 * Animated orb/robot that reacts to voice states
 */

"use client"

import { memo } from "react"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import type { VoiceState } from "@/lib/voice/stateMachine"

export interface RobotOrbProps {
  state: VoiceState
  className?: string
}

const orbVariants = {
  idle: {
    scale: [1, 1.05, 1],
    opacity: [0.9, 1, 0.9],
    y: [0, -10, 0],
  },
  listening: {
    scale: [1, 1.2, 1],
    opacity: [0.8, 1, 0.8],
  },
  transcribing: {
    scale: [1, 1.1, 1],
    opacity: [0.85, 1, 0.85],
  },
  thinking: {
    scale: [1, 1.15, 1],
    opacity: [0.9, 1, 0.9],
    rotate: [0, 360],
  },
  speaking: {
    scale: [1, 1.1, 1],
    opacity: [0.9, 1, 0.9],
    y: [0, -5, 0],
  },
  error: {
    scale: [1, 1.05, 1],
    opacity: [0.6, 0.8, 0.6],
    x: [0, -5, 5, -5, 5, 0],
  },
  offline: {
    scale: 1,
    opacity: 0.5,
  },
}

const getOrbGlow = (state: VoiceState): string => {
  switch (state) {
    case "idle":
      return "shadow-[0_0_40px_rgba(16,185,129,0.3),0_0_80px_rgba(16,185,129,0.1)]"
    case "listening":
      return "shadow-[0_0_60px_rgba(52,211,153,0.6),0_0_120px_rgba(16,185,129,0.3)]"
    case "transcribing":
    case "thinking":
      return "shadow-[0_0_50px_rgba(5,150,105,0.5),0_0_100px_rgba(4,120,87,0.2)]"
    case "speaking":
      return "shadow-[0_0_70px_rgba(52,211,153,0.7),0_0_140px_rgba(16,185,129,0.4)]"
    case "error":
      return "shadow-[0_0_40px_rgba(239,68,68,0.5)]"
    case "offline":
      return "shadow-[0_0_20px_rgba(148,163,184,0.3)]"
    default:
      return ""
  }
}

const getOrbGradient = (state: VoiceState): string => {
  switch (state) {
    case "idle":
      return "bg-gradient-to-br from-blue-500 via-blue-600 to-blue-700"
    case "listening":
      return "bg-gradient-to-br from-blue-400 via-blue-500 to-blue-600"
    case "transcribing":
    case "thinking":
      return "bg-gradient-to-br from-blue-600 via-blue-700 to-blue-800"
    case "speaking":
      return "bg-gradient-to-br from-blue-400 via-blue-500 to-blue-400"
    case "error":
      return "bg-gradient-to-br from-red-500 via-red-600 to-red-700"
    case "offline":
      return "bg-gradient-to-br from-slate-500 via-slate-600 to-slate-700"
    default:
      return "bg-gradient-to-br from-blue-500 via-blue-600 to-blue-700"
  }
}

export const RobotOrb = memo(function RobotOrb({
  state,
  className,
}: RobotOrbProps) {
  const variant = orbVariants[state]
  const duration = state === "idle" ? 3 : state === "listening" ? 1.5 : state === "thinking" ? 2 : 2.5

  return (
    <div className={cn("relative flex items-center justify-center", className)}>
      {/* Outer glow ring */}
      {state === "listening" && (
        <motion.div
          className="absolute w-80 h-80 rounded-full border-2 border-blue-400/30"
          animate={{
            scale: [1, 1.3, 1],
            opacity: [0.5, 0.2, 0.5],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      )}

      {/* Main orb */}
      <motion.div
        className={cn(
          "relative w-64 h-64 rounded-full",
          getOrbGradient(state),
          getOrbGlow(state),
          "before:absolute before:inset-0 before:rounded-full",
          "before:bg-gradient-to-br before:from-white/20 before:to-transparent",
          "before:pointer-events-none"
        )}
        animate={variant}
        transition={{
          duration,
          repeat: state === "offline" || state === "error" ? 0 : Infinity,
          ease: "easeInOut",
        }}
      >
        {/* Inner shine */}
        <div className="absolute inset-0 rounded-full bg-gradient-to-br from-white/30 via-transparent to-transparent opacity-50" />
        
        {/* Center dot */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-8 h-8 rounded-full bg-white/20" />
        </div>
      </motion.div>

      {/* Waveform ring (for listening) */}
      {state === "listening" && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-96 h-96 rounded-full border border-blue-400/20">
            {[...Array(32)].map((_, i) => {
              const angle = (i * 360) / 32
              const radius = 192
              const x = Math.cos((angle * Math.PI) / 180) * radius
              const y = Math.sin((angle * Math.PI) / 180) * radius

              return (
                <motion.div
                  key={i}
                  className="absolute w-1 h-8 bg-blue-400 rounded-full origin-bottom"
                  style={{
                    left: `calc(50% + ${x}px)`,
                    top: `calc(50% + ${y}px)`,
                    transform: `translate(-50%, -100%) rotate(${angle}deg)`,
                  }}
                  animate={{
                    height: [8, 24, 8],
                    opacity: [0.3, 1, 0.3],
                  }}
                  transition={{
                    duration: 1,
                    repeat: Infinity,
                    delay: (i / 32) * 1,
                    ease: "easeInOut",
                  }}
                />
              )
            })}
          </div>
        </div>
      )}

      {/* Thinking swirl */}
      {(state === "thinking" || state === "transcribing") && (
        <motion.div
          className="absolute inset-0 rounded-full border-4 border-transparent border-t-blue-400/50"
          animate={{
            rotate: 360,
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "linear",
          }}
        />
      )}

      {/* Speaking shimmer */}
      {state === "speaking" && (
        <motion.div
          className="absolute inset-0 rounded-full bg-gradient-to-r from-transparent via-white/20 to-transparent"
          animate={{
            x: ["-100%", "100%"],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "linear",
          }}
        />
      )}
    </div>
  )
})

