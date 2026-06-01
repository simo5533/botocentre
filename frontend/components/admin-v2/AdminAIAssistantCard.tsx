"use client"

import { motion } from "framer-motion"
import { Bot, Sparkles, ChevronRight } from "lucide-react"

interface AdminAIAssistantCardProps {
  onAnalyze?: () => void
}

/** Carte Assistant IA — glassmorphism maquette Tableau de bord IA */
export function AdminAIAssistantCard({ onAnalyze }: AdminAIAssistantCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="admin-ai-glass-card"
    >
      <div className="relative z-10 flex flex-col gap-3 xs:flex-row xs:items-center sm:gap-4">
        {/* Robot + étincelles */}
        <div className="relative shrink-0">
          <Sparkles className="admin-ai-sparkle admin-ai-sparkle-tl h-3.5 w-3.5 text-blue-400" />
          <Sparkles className="admin-ai-sparkle admin-ai-sparkle-br h-3 w-3 text-indigo-400" />
          <div className="admin-ai-robot-icon">
            <Bot className="h-7 w-7 text-blue-600" strokeWidth={1.75} />
          </div>
        </div>

        {/* Texte */}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-blue-700 sm:text-base">Assistant IA BotoSchool</p>
          <p className="mt-0.5 text-xs leading-snug text-slate-500 sm:text-sm">
            Vos données, nos algorithmes, des décisions éclairées.
          </p>
        </div>

        {/* Bouton Analyser — contour bleu */}
        <button
          type="button"
          onClick={onAnalyze}
          className="admin-analyser-btn-outline self-start xs:shrink-0 xs:self-center"
        >
          <Sparkles className="admin-sparkle-icon h-3.5 w-3.5" />
          Analyser
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </motion.div>
  )
}
