"use client"

import { motion } from "framer-motion"
import { Sparkles, ChevronRight } from "lucide-react"
import { AgentIALogo } from "@/frontend/components/ai-companion/AgentIALogo"
import { PortalCardFeatherPanel } from "@/frontend/components/portal/design/PortalCardFeatherPanel"
import { AI_FEATHER_PANEL_CLASS } from "@/lib/portal-feather"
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
      transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
      className={cn(
        "portal-feather-card portal-card-split-layout admin-ai-glass-card admin-ai-card-split",
        AI_FEATHER_PANEL_CLASS,
      )}
    >
      <div className="admin-kpi-card-body admin-ai-card-body">
        <div className="relative shrink-0">
          <Sparkles className="admin-ai-sparkle admin-ai-sparkle-tl h-3.5 w-3.5 text-blue-400" />
          <Sparkles className="admin-ai-sparkle admin-ai-sparkle-br h-3 w-3 text-indigo-400" />
          <div className="admin-ai-robot-icon overflow-hidden bg-white">
            <AgentIALogo size={44} />
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-[#1D6FFF] sm:text-base">Agent IA BotoSchool</p>
          <p className="mt-0.5 text-xs leading-snug text-slate-500 sm:text-sm">
            Donnez une tâche : ajouter, modifier ou supprimer (élèves, classes, paiements, inscriptions…).
          </p>
        </div>
      </div>

      <PortalCardFeatherPanel tone="ai" size="ai">
        <button
          type="button"
          onClick={onOpenGuide}
          className="admin-analyser-btn whitespace-nowrap"
          aria-expanded={guideOpen}
        >
          <Sparkles className="admin-sparkle-icon h-3.5 w-3.5 shrink-0" />
          <span className="text-[11px] font-semibold tracking-tight sm:text-xs">
            {guideOpen ? "Masquer" : "Ask BotoSchool"}
          </span>
          <ChevronRight className={cn("h-3.5 w-3.5 shrink-0 transition-transform", guideOpen && "rotate-90")} />
        </button>
      </PortalCardFeatherPanel>
    </motion.div>
  )
}
