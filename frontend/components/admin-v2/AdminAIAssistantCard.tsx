"use client"

import { motion } from "framer-motion"
import { Bot, Sparkles, ChevronRight } from "lucide-react"
import { AdminAICardDecor } from "@/frontend/components/admin-v2/AdminAICardDecor"
import { cn } from "@/lib/utils"

interface AdminAIAssistantCardProps {
  onOpenGuide?: () => void
  guideOpen?: boolean
}

/** Carte Assistant IA — glassmorphism maquette Tableau de bord IA */
export function AdminAIAssistantCard({ onOpenGuide, guideOpen }: AdminAIAssistantCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="admin-ai-glass-card"
    >
      <AdminAICardDecor />
      <span className="admin-kpi-stripe relative z-10 bg-blue-600" aria-hidden />

      <div className="relative z-10 flex flex-1 flex-col gap-3 xs:flex-row xs:items-center sm:gap-4">
        <div className="relative shrink-0">
          <Sparkles className="admin-ai-sparkle admin-ai-sparkle-tl h-3.5 w-3.5 text-blue-400" />
          <Sparkles className="admin-ai-sparkle admin-ai-sparkle-br h-3 w-3 text-indigo-400" />
          <div className="admin-ai-robot-icon">
            <Bot className="h-7 w-7 text-blue-600" strokeWidth={1.75} />
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-blue-700 sm:text-base">Assistant IA BotoSchool</p>
          <p className="mt-0.5 text-xs leading-snug text-slate-500 sm:text-sm">
            Guide interactif : apprenez à utiliser chaque rubrique du panneau admin.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenGuide}
          className="admin-analyser-btn-outline relative z-10 self-start xs:shrink-0 xs:self-center"
          aria-expanded={guideOpen}
        >
          <Sparkles className="admin-sparkle-icon h-3.5 w-3.5" />
          {guideOpen ? "Masquer" : "Analyser"}
          <ChevronRight className={cn("h-4 w-4 transition-transform", guideOpen && "rotate-90")} />
        </button>
      </div>
    </motion.div>
  )
}
