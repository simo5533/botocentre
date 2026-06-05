/**
 * Widgets Panel — widgets avec plume horizontale
 */

"use client"

import { memo } from "react"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { EmptyListState } from "@/components/ui/empty-state"
import { StudentFeatherCard } from "@/frontend/components/portal/design/StudentFeatherCard"

export interface WidgetsPanelProps {
  className?: string
}

const WIDGETS = [
  {
    title: "Calendrier",
    tone: "emerald" as const,
    emptyTitle: "Calendrier à venir",
    emptyDescription: "Les événements du calendrier apparaîtront ici",
    delay: 0,
  },
  {
    title: "Prochains délais",
    tone: "orange" as const,
    emptyTitle: "Aucun délai à venir",
    emptyDescription: "Les délais importants apparaîtront ici",
    delay: 0.1,
  },
  {
    title: "Statut des attestations",
    tone: "purple" as const,
    emptyTitle: "Aucune attestation",
    emptyDescription: "Générez votre première attestation pour commencer",
    delay: 0.2,
  },
  {
    title: "Support",
    tone: "blue" as const,
    emptyTitle: "Besoin d'aide ?",
    emptyDescription: "Contactez le support depuis la section dédiée",
    delay: 0.3,
  },
] as const

export const WidgetsPanel = memo(function WidgetsPanel({ className }: WidgetsPanelProps) {
  return (
    <div className={cn("grid grid-cols-1 gap-[18px] lg:grid-cols-2 lg:gap-5", className)}>
      {WIDGETS.map((widget) => (
        <motion.div
          key={widget.title}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: widget.delay }}
        >
          <StudentFeatherCard tone={widget.tone}>
            <h3 className="portal-feather-card-title mb-4 text-sm sm:text-base">{widget.title}</h3>
            <EmptyListState title={widget.emptyTitle} description={widget.emptyDescription} />
          </StudentFeatherCard>
        </motion.div>
      ))}
    </div>
  )
})
