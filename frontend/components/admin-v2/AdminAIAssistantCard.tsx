"use client"

import { motion } from "framer-motion"
import { Bot, Sparkles, ChevronRight } from "lucide-react"
import { PortalCardFeatherPanel } from "@/frontend/components/portal/design/PortalCardFeatherPanel"
import { cn } from "@/lib/utils"

interface AdminAIAssistantCardProps {
  onOpenGuide?: () => void
  guideOpen?: boolean
}

export function AdminAIAssistantCard({ onOpenGuide, guideOpen }: AdminAIAssistantCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="portal-feather-card portal-card-split-layout admin-ai-glass-card admin-ai-card-split"
    >
      <div className="admin-ai-card-body">
        <div className="relative shrink-0">
          <Sparkles className="admin-ai-sparkle admin-ai-sparkle-tl h-3.5 w-3.5 text-blue-400" />
          <Sparkles className="admin-ai-sparkle admin-ai-sparkle-br h-3 w-3 text-indigo-400" />
          <div className="admin-ai-robot-icon">
            <Bot className="h-7 w-7 text-blue-600" strokeWidth={1.75} />
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-[#1D6FFF] sm:text-base">Assistant IA BoToSchool</p>
          <p className="mt-0.5 text-xs leading-snug text-[#64748B] sm:text-sm">
            Analysez vos données scolaires et identifiez les priorités de votre établissement.
          </p>
        </div>
      </div>

      <PortalCardFeatherPanel tone="ai">
        <button
          type="button"
          onClick={onOpenGuide}
          className="admin-analyser-btn-outline arrow-button"
          aria-expanded={guideOpen}
        >
          <Sparkles className="admin-sparkle-icon h-3.5 w-3.5" />
          <span>{guideOpen ? "Masquer" : "Analyser"}</span>
          <ChevronRight className={cn("h-4 w-4 transition-transform", guideOpen && "rotate-90")} />
        </button>
      </PortalCardFeatherPanel>
    </motion.div>
  )
}
