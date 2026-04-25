/**
 * Robot Avatar Component
 * 
 * 3D cute robot avatar with facial expressions and gestures
 * Reacts to voice assistant states
 */

"use client"

import { memo, useEffect, useState } from "react"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import type { VoiceState } from "@/lib/voice/stateMachine"

export interface RobotAvatarProps {
  state: VoiceState
  level?: number // Audio level (0-1) for visual feedback
  size?: number // Size in pixels (default: 256)
  className?: string
}

// Breathing animation (idle)
const breathingVariants = {
  idle: {
    scale: [1, 1.02, 1],
    y: [0, -2, 0],
  },
}

// Listening animation (pulsation + antenna movement)
const listeningVariants = {
  listening: {
    scale: [1, 1.05, 1],
  },
}

// Thinking animation (scan/glow)
const thinkingVariants = {
  thinking: {
    rotate: [0, 5, -5, 0],
  },
}

// Speaking animation (mouth + particles)
const speakingVariants = {
  speaking: {
    scale: [1, 1.03, 1],
    y: [0, -3, 0],
  },
}

// Error animation (shake + sad)
const errorVariants = {
  error: {
    x: [0, -8, 8, -8, 8, 0],
    y: [0, -2, 0],
    rotate: [0, -2, 2, -2, 2, 0],
  },
}

// Get color based on state
const getStateColor = (state: VoiceState): string => {
  switch (state) {
    case "idle":
      return "#10b981" // blue-500
    case "listening":
      return "#34d399" // blue-400
    case "transcribing":
    case "thinking":
      return "#059669" // blue-600
    case "speaking":
      return "#34d399" // blue-400
    case "error":
      return "#ef4444" // red-500
    case "offline":
      return "#64748b" // slate-500
    default:
      return "#10b981"
  }
}

// Get glow color
const getGlowColor = (state: VoiceState): string => {
  const color = getStateColor(state)
  return color
}

export const RobotAvatar = memo(function RobotAvatar({
  state,
  level = 0,
  size = 256,
  className,
}: RobotAvatarProps) {
  const [isBlinking, setIsBlinking] = useState(false)
  const primaryColor = getStateColor(state)
  const glowColor = getGlowColor(state)

  // Auto-blink animation
  useEffect(() => {
    if (state === "idle" || state === "offline") {
      const blinkInterval = setInterval(() => {
        setIsBlinking(true)
        setTimeout(() => setIsBlinking(false), 150)
      }, 3000 + Math.random() * 2000) // Blink every 3-5 seconds

      return () => clearInterval(blinkInterval)
    }
    return undefined
  }, [state])

  // Calculate antenna movement based on level (listening/speaking)
  const antennaOffset = state === "listening" || state === "speaking" 
    ? Math.sin(Date.now() / 200) * (5 + level * 10) 
    : 0

  // Calculate mouth opening for speaking
  const mouthOpen = state === "speaking" ? 0.3 + Math.sin(Date.now() / 100) * 0.2 : 0

  return (
    <div className={cn("relative flex items-center justify-center", className)}>
      {/* Glow effect */}
      <motion.div
        className="absolute rounded-full blur-2xl opacity-50"
        style={{
          width: size * 1.2,
          height: size * 1.2,
          backgroundColor: glowColor,
        }}
        animate={{
          scale: state === "listening" ? [1, 1.2, 1] : state === "speaking" ? [1, 1.1, 1] : 1,
          opacity: state === "listening" ? [0.5, 0.7, 0.5] : state === "speaking" ? [0.4, 0.6, 0.4] : 0.3,
        }}
        transition={{
          duration: 1.5,
          repeat: state === "listening" || state === "speaking" ? Infinity : 0,
          ease: "easeInOut",
        }}
      />

      {/* Main robot container */}
      <motion.svg
        width={size}
        height={size}
        viewBox="0 0 256 256"
        className="relative z-10"
        animate={
          state === "idle"
            ? breathingVariants.idle
            : state === "listening"
            ? listeningVariants.listening
            : state === "thinking" || state === "transcribing"
            ? thinkingVariants.thinking
            : state === "speaking"
            ? speakingVariants.speaking
            : state === "error"
            ? errorVariants.error
            : {}
        }
        transition={{
          duration: state === "idle" ? 3 : state === "listening" ? 1.5 : state === "thinking" ? 2 : state === "speaking" ? 1 : 0.5,
          repeat: state === "error" ? 0 : Infinity,
          ease: "easeInOut",
        }}
      >
        {/* Antennas/Ears */}
        <motion.g
          animate={{
            y: [0, antennaOffset, 0],
          }}
          transition={{
            duration: 0.5,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          {/* Left antenna */}
          <motion.path
            d="M 80 40 Q 70 20 60 10 Q 50 0 40 5"
            stroke={primaryColor}
            strokeWidth="4"
            fill="none"
            strokeLinecap="round"
            animate={{
              pathLength: state === "listening" ? [0.5, 1, 0.5] : 1,
            }}
            transition={{
              duration: 1,
              repeat: state === "listening" ? Infinity : 0,
            }}
          />
          <circle cx="40" cy="5" r="6" fill={primaryColor} />

          {/* Right antenna */}
          <motion.path
            d="M 176 40 Q 186 20 196 10 Q 206 0 216 5"
            stroke={primaryColor}
            strokeWidth="4"
            fill="none"
            strokeLinecap="round"
            animate={{
              pathLength: state === "listening" ? [0.5, 1, 0.5] : 1,
            }}
            transition={{
              duration: 1,
              repeat: state === "listening" ? Infinity : 0,
              delay: 0.2,
            }}
          />
          <circle cx="216" cy="5" r="6" fill={primaryColor} />
        </motion.g>

        {/* Head (rounded square) */}
        <motion.rect
          x="60"
          y="50"
          width="136"
          height="136"
          rx="20"
          ry="20"
          fill="white"
          stroke={primaryColor}
          strokeWidth="3"
          animate={{
            strokeWidth: state === "listening" ? [3, 4, 3] : 3,
          }}
          transition={{
            duration: 1,
            repeat: state === "listening" ? Infinity : 0,
          }}
        />

        {/* Face screen (dark area) */}
        <rect
          x="70"
          y="70"
          width="116"
          height="96"
          rx="10"
          ry="10"
          fill="#1e293b"
        />

        {/* Eyes */}
        <g>
          {/* Left eye */}
          <motion.circle
            cx="110"
            cy="118"
            r="18"
            fill={state === "error" ? "#ef4444" : "#2dd4bf"}
            animate={{
              scale: isBlinking ? [1, 1, 0.1, 1] : 1,
              opacity: state === "error" ? [1, 0.7, 1] : 1,
            }}
            transition={{
              duration: isBlinking ? 0.2 : 0,
            }}
          />
          {/* Right eye */}
          <motion.circle
            cx="146"
            cy="118"
            r="18"
            fill={state === "error" ? "#ef4444" : "#2dd4bf"}
            animate={{
              scale: isBlinking ? [1, 1, 0.1, 1] : 1,
              opacity: state === "error" ? [1, 0.7, 1] : 1,
            }}
            transition={{
              duration: isBlinking ? 0.2 : 0,
            }}
          />

          {/* Eye movement (thinking) */}
          {(state === "thinking" || state === "transcribing") && (
            <motion.g
              animate={{
                x: [0, 5, -5, 0],
                y: [0, 3, -3, 0],
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              <circle cx="110" cy="118" r="8" fill="#0f172a" />
              <circle cx="146" cy="118" r="8" fill="#0f172a" />
            </motion.g>
          )}
        </g>

        {/* Focus brackets (corners) */}
        <g opacity="0.6">
          <path d="M 75 75 L 85 75 L 85 85" stroke="white" strokeWidth="2" fill="none" />
          <path d="M 181 75 L 171 75 L 171 85" stroke="white" strokeWidth="2" fill="none" />
          <path d="M 75 161 L 85 161 L 85 151" stroke="white" strokeWidth="2" fill="none" />
          <path d="M 181 161 L 171 161 L 171 151" stroke="white" strokeWidth="2" fill="none" />
        </g>

        {/* Mouth (speaking animation) */}
        {state === "speaking" && (
          <motion.ellipse
            cx="128"
            cy="150"
            rx={20 + (mouthOpen || 0) * 15}
            ry={8 + (mouthOpen || 0) * 10}
            fill={primaryColor}
            animate={{
              ry: [8, 18, 8],
            }}
            transition={{
              duration: 0.3,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        )}

        {/* Sad mouth (error) */}
        {state === "error" && (
          <motion.path
            d="M 108 150 Q 128 140 148 150"
            stroke={primaryColor}
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
            animate={{
              pathLength: [0, 1],
            }}
            transition={{
              duration: 0.5,
            }}
          />
        )}

        {/* Body (upper teal section) */}
        <motion.rect
          x="80"
          y="200"
          width="96"
          height="40"
          rx="20"
          ry="20"
          fill={primaryColor}
          animate={{
            scaleY: state === "listening" ? [1, 1.05, 1] : 1,
          }}
          transition={{
            duration: 1,
            repeat: state === "listening" ? Infinity : 0,
          }}
        />

        {/* Body button/indicator */}
        <motion.circle
          cx="128"
          cy="220"
          r="12"
          fill="#2dd4bf"
          animate={{
            scale: state === "listening" || state === "speaking" ? [1, 1.2, 1] : 1,
            opacity: state === "listening" || state === "speaking" ? [0.8, 1, 0.8] : 0.8,
          }}
          transition={{
            duration: 1,
            repeat: state === "listening" || state === "speaking" ? Infinity : 0,
          }}
        />

        {/* Lower body (white/grey) */}
        <motion.ellipse
          cx="128"
          cy="240"
          rx="60"
          ry="20"
          fill="#f1f5f9"
          stroke={primaryColor}
          strokeWidth="2"
          animate={{
            scaleY: state === "idle" ? [1, 1.02, 1] : 1,
          }}
          transition={{
            duration: 3,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />

        {/* Arms */}
        <g>
          {/* Left arm */}
          <motion.g
            animate={{
              rotate: state === "listening" ? [0, 5, -5, 0] : 0,
            }}
            transition={{
              duration: 2,
              repeat: state === "listening" ? Infinity : 0,
            }}
          >
            <ellipse cx="60" cy="220" rx="12" ry="20" fill={primaryColor} />
            <ellipse cx="50" cy="235" rx="8" ry="25" fill="#f1f5f9" />
          </motion.g>

          {/* Right arm */}
          <motion.g
            animate={{
              rotate: state === "listening" ? [0, -5, 5, 0] : 0,
            }}
            transition={{
              duration: 2,
              repeat: state === "listening" ? Infinity : 0,
              delay: 0.5,
            }}
          >
            <ellipse cx="196" cy="220" rx="12" ry="20" fill={primaryColor} />
            <ellipse cx="206" cy="235" rx="8" ry="25" fill="#f1f5f9" />
          </motion.g>
        </g>

        {/* Thinking scan line */}
        {(state === "thinking" || state === "transcribing") && (
          <motion.rect
            x="70"
            y="70"
            width="116"
            height="4"
            fill={primaryColor}
            opacity="0.6"
            animate={{
              y: [70, 166, 70],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        )}

        {/* Speaking particles */}
        {state === "speaking" && (
          <>
            {[...Array(6)].map((_, i) => (
              <motion.circle
                key={i}
                cx={128 + (i - 3) * 20}
                cy={140}
                r="3"
                fill={primaryColor}
                opacity="0.6"
                animate={{
                  y: [140, 100 - i * 5],
                  opacity: [0.6, 0],
                  scale: [1, 0.5],
                }}
                transition={{
                  duration: 1,
                  repeat: Infinity,
                  delay: i * 0.1,
                  ease: "easeOut",
                }}
              />
            ))}
          </>
        )}
      </motion.svg>
    </div>
  )
})

