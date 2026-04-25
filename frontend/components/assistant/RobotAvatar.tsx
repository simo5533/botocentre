/**
 * Robot Avatar Component
 * 
 * Cute robot mascot that changes expression based on state
 */

"use client"

import { memo } from "react"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import type { VoiceState } from "./VoiceOrb"

export interface RobotAvatarProps {
  state: VoiceState
  size?: "sm" | "md" | "lg" | "xl"
  className?: string
}

const sizeClasses = {
  sm: "w-32 h-32",
  md: "w-48 h-48",
  lg: "w-64 h-64",
  xl: "w-80 h-80",
}

const getRobotExpression = (state: VoiceState) => {
  switch (state) {
    case "idle":
      return { eyes: "happy", mouth: "smile" }
    case "listening":
      return { eyes: "wide", mouth: "open" }
    case "thinking":
      return { eyes: "thinking", mouth: "neutral" }
    case "speaking":
      return { eyes: "happy", mouth: "talking" }
    case "error":
      return { eyes: "sad", mouth: "frown" }
    case "offline":
      return { eyes: "sleep", mouth: "neutral" }
    default:
      return { eyes: "happy", mouth: "smile" }
  }
}

export const RobotAvatar = memo(function RobotAvatar({
  state,
  size = "lg",
  className,
}: RobotAvatarProps) {
  const expression = getRobotExpression(state)
  const isAnimated = state !== "offline" && state !== "error"

  return (
    <motion.div
      className={cn(
        "relative flex items-center justify-center",
        sizeClasses[size],
        className
      )}
      animate={
        isAnimated
          ? {
              y: [0, -8, 0],
            }
          : {}
      }
      transition={{
        duration: 2,
        repeat: Infinity,
        ease: "easeInOut",
      }}
    >
      {/* Robot Body - Cute glossy 3D style (Emerald theme) */}
      <motion.div
        className={cn(
          "relative rounded-3xl",
          "bg-gradient-to-br from-blue-100 via-blue-50 to-white",
          "border-2 border-blue-200/50",
          "shadow-[0_8px_32px_rgba(16,185,129,0.15)]",
          "before:absolute before:inset-0 before:rounded-3xl",
          "before:bg-gradient-to-br before:from-white/40 before:to-transparent",
          "before:pointer-events-none",
          size === "sm" ? "w-24 h-32" :
          size === "md" ? "w-36 h-48" :
          size === "lg" ? "w-48 h-64" :
          "w-60 h-80"
        )}
        style={{
          boxShadow: "0 8px 32px rgba(16, 185, 129, 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.5)",
        }}
      >
        {/* Face */}
        <div className="absolute inset-x-0 top-1/4 flex flex-col items-center gap-2">
          {/* Eyes */}
          <div className="flex gap-3">
            {expression.eyes === "happy" && (
              <>
                <motion.div
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 2, repeat: Infinity, delay: 0 }}
                  className="w-3 h-3 rounded-full bg-blue-600"
                />
                <motion.div
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 2, repeat: Infinity, delay: 0.2 }}
                  className="w-3 h-3 rounded-full bg-blue-600"
                />
              </>
            )}
            {expression.eyes === "wide" && (
              <>
                <motion.div
                  animate={{ scale: [1, 1.3, 1] }}
                  transition={{ duration: 0.5, repeat: Infinity }}
                  className="w-4 h-4 rounded-full bg-blue-500"
                />
                <motion.div
                  animate={{ scale: [1, 1.3, 1] }}
                  transition={{ duration: 0.5, repeat: Infinity, delay: 0.1 }}
                  className="w-4 h-4 rounded-full bg-blue-500"
                />
              </>
            )}
            {expression.eyes === "thinking" && (
              <>
                <motion.div
                  animate={{ rotate: [0, 360] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  className="w-3 h-3 rounded-full bg-blue-600"
                />
                <motion.div
                  animate={{ rotate: [0, -360] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  className="w-3 h-3 rounded-full bg-blue-600"
                />
              </>
            )}
            {expression.eyes === "sad" && (
              <>
                <div className="w-3 h-3 rounded-full bg-red-500" />
                <div className="w-3 h-3 rounded-full bg-red-500" />
              </>
            )}
            {expression.eyes === "sleep" && (
              <>
                <div className="w-4 h-1 bg-slate-400 rounded-full" />
                <div className="w-4 h-1 bg-slate-400 rounded-full" />
              </>
            )}
          </div>

          {/* Mouth */}
          {expression.mouth === "smile" && (
            <svg className="w-10 h-6" viewBox="0 0 40 40">
              <motion.path
                d="M 10 20 Q 20 30 30 20"
                stroke="currentColor"
                strokeWidth="2"
                fill="none"
                className="text-blue-600"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.5 }}
              />
            </svg>
          )}
          {expression.mouth === "open" && (
            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 0.3, repeat: Infinity }}
              className="w-6 h-6 rounded-full bg-blue-500"
            />
          )}
          {expression.mouth === "talking" && (
            <motion.div
              animate={{ height: [4, 8, 4] }}
              transition={{ duration: 0.2, repeat: Infinity }}
              className="w-8 h-2 rounded-full bg-blue-500"
            />
          )}
          {expression.mouth === "frown" && (
            <svg className="w-10 h-6" viewBox="0 0 40 40">
              <path
                d="M 10 25 Q 20 15 30 25"
                stroke="currentColor"
                strokeWidth="2"
                fill="none"
                className="text-red-500"
              />
            </svg>
          )}
          {expression.mouth === "neutral" && (
            <div className="w-8 h-1 rounded-full bg-slate-400" />
          )}
        </div>

        {/* Decorative elements */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1">
          {[...Array(3)].map((_, i) => (
            <motion.div
              key={i}
              animate={{
                opacity: [0.3, 0.7, 0.3],
              }}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                delay: i * 0.2,
              }}
              className="w-2 h-2 rounded-full bg-blue-400"
            />
          ))}
        </div>

        {/* Glow effect */}
        {isAnimated && (
          <motion.div
            animate={{
              opacity: [0.3, 0.6, 0.3],
              scale: [1, 1.1, 1],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
            }}
            className="absolute inset-0 rounded-3xl bg-blue-400/20 blur-xl -z-10"
          />
        )}
      </motion.div>
    </motion.div>
  )
})

