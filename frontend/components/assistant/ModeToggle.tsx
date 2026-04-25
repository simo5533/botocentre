/**
 * Mode Toggle Component
 * 
 * Toggle between Text, Voice→Text, and Voice→Voice modes
 */

"use client"

import { motion } from "framer-motion"
import { Type, Mic, Volume2 } from "lucide-react"
import { cn } from "@/lib/utils"

export type AssistantMode = "text" | "voice-text" | "voice-voice"

export interface ModeToggleProps {
  mode: AssistantMode
  onModeChange: (mode: AssistantMode) => void
  className?: string
}

const modes: Array<{ id: AssistantMode; label: string; icon: typeof Type; description: string }> = [
  {
    id: "text",
    label: "Texte",
    icon: Type,
    description: "Chat textuel",
  },
  {
    id: "voice-text",
    label: "Voix → Texte",
    icon: Mic,
    description: "Parlez, répondez en texte",
  },
  {
    id: "voice-voice",
    label: "Voix → Voix",
    icon: Volume2,
    description: "Parlez, répondez en voix",
  },
]

export function ModeToggle({ mode, onModeChange, className }: ModeToggleProps) {
  return (
    <div className={cn("flex gap-2 p-1 glass rounded-xl", className)}>
      {modes.map((modeOption) => {
        const Icon = modeOption.icon
        const isActive = mode === modeOption.id

        return (
          <motion.button
            key={modeOption.id}
            onClick={() => onModeChange(modeOption.id)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className={cn(
              "flex-1 flex flex-col items-center gap-1.5 px-4 py-3 rounded-lg",
              "transition-all duration-200",
              isActive
                ? "bg-blue-500 text-white shadow-md shadow-blue-500/20"
                : "text-slate-600 hover:bg-blue-50 hover:text-blue-700"
            )}
            aria-label={modeOption.description}
            aria-pressed={isActive}
          >
            <Icon className={cn("w-5 h-5", isActive ? "text-white" : "text-slate-500")} />
            <span className="text-xs font-semibold">{modeOption.label}</span>
          </motion.button>
        )
      })}
    </div>
  )
}

