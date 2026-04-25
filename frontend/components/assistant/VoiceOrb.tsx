/**
 * Voice Orb Component
 * 
 * Premium animated orb for voice assistant states
 */

"use client"

import { memo } from "react"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { Mic, Loader2, Volume2, AlertCircle, WifiOff } from "lucide-react"
import { WaveformRing } from "./WaveformRing"

export type VoiceState = 
  | "idle"
  | "listening"
  | "thinking"
  | "speaking"
  | "error"
  | "offline"

export interface VoiceOrbProps {
  state: VoiceState
  size?: "sm" | "md" | "lg" | "xl"
  className?: string
  showWaveform?: boolean
  audioStream?: MediaStream | null
}

const sizeClasses = {
  sm: "w-24 h-24",
  md: "w-32 h-32",
  lg: "w-48 h-48",
  xl: "w-64 h-64",
}

const iconSizes = {
  sm: "w-6 h-6",
  md: "w-8 h-8",
  lg: "w-12 h-12",
  xl: "w-16 h-16",
}

const stateConfig = {
  idle: {
    bg: "bg-gradient-to-br from-blue-400 via-blue-500 to-blue-600",
    glow: "shadow-[0_0_20px_rgba(16,185,129,0.3)]",
    icon: null,
    animation: {
      scale: [1, 1.02, 1],
      opacity: [0.9, 1, 0.9],
    },
  },
  listening: {
    bg: "bg-gradient-to-br from-blue-300 via-blue-400 to-blue-500",
    glow: "shadow-[0_0_40px_rgba(52,211,153,0.5),0_0_80px_rgba(16,185,129,0.3)]",
    icon: Mic,
    animation: {
      scale: [1, 1.15, 1],
      opacity: [0.8, 1, 0.8],
    },
  },
  thinking: {
    bg: "bg-gradient-to-br from-blue-500 via-blue-600 to-blue-700",
    glow: "shadow-[0_0_30px_rgba(5,150,105,0.4),0_0_60px_rgba(4,120,87,0.2)]",
    icon: Loader2,
    animation: {
      scale: [1, 1.1, 1],
      opacity: [0.85, 1, 0.85],
    },
  },
  speaking: {
    bg: "bg-gradient-to-br from-blue-400 via-blue-500 to-blue-400",
    glow: "shadow-[0_0_35px_rgba(52,211,153,0.5),0_0_70px_rgba(16,185,129,0.3)]",
    icon: Volume2,
    animation: {
      scale: [1, 1.12, 1],
      opacity: [0.9, 1, 0.9],
    },
  },
  error: {
    bg: "bg-gradient-to-br from-red-400 via-red-500 to-red-600",
    glow: "shadow-[0_0_30px_rgba(239,68,68,0.5)]",
    icon: AlertCircle,
    animation: {
      scale: [1, 1.1, 1],
      opacity: [0.8, 1, 0.8],
    },
  },
  offline: {
    bg: "bg-gradient-to-br from-slate-400 via-slate-500 to-slate-600",
    glow: "shadow-[0_0_20px_rgba(148,163,184,0.3)]",
    icon: WifiOff,
    animation: {
      scale: 1,
      opacity: 0.6,
    },
  },
}

export const VoiceOrb = memo(function VoiceOrb({
  state,
  size = "lg",
  className,
  showWaveform = true,
  audioStream,
}: VoiceOrbProps) {
  const config = stateConfig[state]
  const Icon = config.icon

  const isAnimated = state !== "offline" && state !== "error"
  const animationDuration = state === "listening" ? 1.5 : state === "thinking" ? 2 : 2.5

  return (
    <div className={cn("relative flex items-center justify-center", className)}>
      {/* Orb */}
      <motion.div
        animate={isAnimated ? config.animation : {}}
        transition={{
          duration: animationDuration,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className={cn(
          "relative rounded-full",
          config.bg,
          config.glow,
          sizeClasses[size],
          "flex items-center justify-center",
          "before:absolute before:inset-0 before:rounded-full before:bg-gradient-to-br before:from-white/20 before:to-transparent before:blur-xl"
        )}
      >
        {/* Pulsing rings for listening */}
        {state === "listening" && (
          <>
            <motion.div
              animate={{ scale: [1, 1.5, 2], opacity: [0.8, 0.4, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="absolute inset-0 rounded-full border-2 border-blue-400"
            />
            <motion.div
              animate={{ scale: [1, 1.3, 1.6], opacity: [0.6, 0.3, 0] }}
              transition={{ duration: 2, repeat: Infinity, delay: 0.3 }}
              className="absolute inset-0 rounded-full border-2 border-blue-300"
            />
          </>
        )}

        {/* Orbital particles for thinking */}
        {state === "thinking" && (
          <div className="absolute inset-0">
            {[...Array(3)].map((_, i) => (
              <motion.div
                key={i}
                animate={{ rotate: 360 }}
                transition={{
                  duration: 3 + i,
                  repeat: Infinity,
                  ease: "linear",
                }}
                className="absolute inset-0"
              >
                <div
                  className="absolute top-0 left-1/2 w-2 h-2 rounded-full bg-blue-300"
                  style={{ transform: "translateX(-50%) translateY(-50%)" }}
                />
              </motion.div>
            ))}
          </div>
        )}

        {/* Center icon */}
        {Icon && (
          <motion.div
            animate={state === "thinking" ? { rotate: 360 } : {}}
            transition={
              state === "thinking"
                ? { duration: 2, repeat: Infinity, ease: "linear" }
                : {}
            }
            className={cn("text-white", iconSizes[size])}
          >
            <Icon className="w-full h-full" />
          </motion.div>
        )}
      </motion.div>

      {/* Waveform Ring around orb */}
      {showWaveform && (state === "listening" || state === "speaking") && (
        <WaveformRing
          isActive={state === "listening"}
          audioStream={audioStream}
          className="absolute inset-0"
        />
      )}
    </div>
  )
})

