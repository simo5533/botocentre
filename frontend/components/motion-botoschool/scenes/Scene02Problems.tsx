"use client"

/**
 * SCÈNE 2 — 5s à 12s
 * Cartes problèmes des écoles
 * Voix-off : « Entre administration, enseignants, parents, élèves et transport scolaire… »
 */

import { MotionGlassCard } from "../MotionGlassCard"
import { SceneHeadline, SceneOverlay } from "../SceneHeadline"
import { motion } from "framer-motion"
import {
  AlertTriangle,
  Bus,
  Database,
  FileSpreadsheet,
  MessageSquareOff,
} from "lucide-react"

const PROBLEMS = [
  { icon: Database, label: "Gestion dispersée", color: "from-red-500/20 to-orange-500/10" },
  { icon: MessageSquareOff, label: "Communication difficile", color: "from-amber-500/20 to-yellow-500/10" },
  { icon: FileSpreadsheet, label: "Absences et bulletins manuels", color: "from-orange-500/20 to-red-500/10" },
  { icon: Bus, label: "Transport non suivi", color: "from-rose-500/20 to-pink-500/10" },
  { icon: AlertTriangle, label: "Données mal organisées", color: "from-red-600/20 to-amber-500/10" },
]

type Scene02ProblemsProps = {
  progress: number
}

export function Scene02Problems({ progress }: Scene02ProblemsProps) {
  return (
    <>
      <SceneHeadline title="Gérer une école ne doit plus être compliqué" />
      <SceneOverlay className="pt-24">
        <div className="grid grid-cols-5 gap-5 px-16">
          {PROBLEMS.map((item, i) => {
            const delay = i * 0.12
            const cardProgress = Math.max(0, Math.min((progress - delay) / 0.35, 1))
            const Icon = item.icon

            return (
              <motion.div
                key={item.label}
                initial={false}
                animate={{
                  opacity: cardProgress,
                  y: (1 - cardProgress) * 40,
                  scale: 0.9 + cardProgress * 0.1,
                }}
              >
                <MotionGlassCard
                  className={`flex h-[220px] flex-col items-center justify-center gap-4 bg-gradient-to-br ${item.color} p-6`}
                >
                  <div className="rounded-xl bg-[#2563EB]/10 p-4">
                    <Icon className="h-10 w-10 text-red-500" strokeWidth={1.5} />
                  </div>
                  <p className="text-center text-[20px] font-semibold leading-snug text-[#102A43]">
                    {item.label}
                  </p>
                </MotionGlassCard>
              </motion.div>
            )
          })}
        </div>
      </SceneOverlay>
    </>
  )
}
