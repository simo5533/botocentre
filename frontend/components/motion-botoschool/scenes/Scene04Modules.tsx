"use client"

/**
 * SCÈNE 4 — 20s à 32s
 * Modules autour du dashboard
 * Voix-off : « Les tâches répétitives sont simplifiées… »
 */

import { MotionGlassCard } from "../MotionGlassCard"
import { SceneHeadline, SceneOverlay } from "../SceneHeadline"
import { motion } from "framer-motion"
import {
  Calendar,
  ClipboardList,
  CreditCard,
  FileText,
  MessageCircle,
  UserCheck,
} from "lucide-react"

const MODULES = [
  { icon: UserCheck, label: "Gestion des élèves" },
  { icon: ClipboardList, label: "Absences & retards" },
  { icon: FileText, label: "Notes & bulletins" },
  { icon: Calendar, label: "Emploi du temps automatique" },
  { icon: MessageCircle, label: "Communication parents" },
  { icon: CreditCard, label: "Paiements & suivi administratif" },
]

type Scene04ModulesProps = {
  progress: number
}

export function Scene04Modules({ progress }: Scene04ModulesProps) {
  const hubScale = 0.9 + Math.min(progress / 0.2, 1) * 0.1

  return (
    <>
      <SceneHeadline title="Automatisez la gestion quotidienne" />
      <SceneOverlay className="pt-20">
        <div className="relative h-[650px] w-[1100px]">
          {/* Hub central */}
          <motion.div
            className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2"
            animate={{ scale: hubScale }}
          >
            <MotionGlassCard glow className="flex h-[200px] w-[320px] flex-col items-center justify-center gap-3">
              <div className="text-4xl font-bold text-[#102A43]">BotoSchool</div>
              <div className="text-lg text-[#0B3A67]/80">Centre de pilotage</div>
              <div className="mt-2 flex gap-2">
                {[1, 2, 3].map((n) => (
                  <motion.div
                    key={n}
                    className="h-2 w-8 rounded-full bg-[#1D6FFF]/60"
                    animate={{ opacity: [0.4, 1, 0.4] }}
                    transition={{ duration: 1.5, repeat: Number.POSITIVE_INFINITY, delay: n * 0.2 }}
                  />
                ))}
              </div>
            </MotionGlassCard>
          </motion.div>

          {/* Modules en orbite */}
          {MODULES.map((mod, i) => {
            const angle = (i / MODULES.length) * 360 - 90
            const rad = (angle * Math.PI) / 180
            const radius = 320 + (i % 2) * 20
            const x = Math.cos(rad) * radius
            const y = Math.sin(rad) * radius
            const delay = i * 0.08
            const modProgress = Math.max(0, Math.min((progress - delay) / 0.3, 1))
            const Icon = mod.icon

            return (
              <motion.div
                key={mod.label}
                className="absolute left-1/2 top-1/2 z-20"
                style={{ x: x - 130, y: y - 48 }}
                initial={false}
                animate={{
                  opacity: modProgress,
                  scale: 0.7 + modProgress * 0.3,
                  rotate: (1 - modProgress) * -8,
                }}
              >
                <MotionGlassCard className="flex w-[260px] items-center gap-4 px-5 py-4">
                  <div className="rounded-lg bg-[#2563EB]/10 p-2.5">
                    <Icon className="h-7 w-7 text-[#2563EB]" strokeWidth={1.5} />
                  </div>
                  <span className="text-[17px] font-semibold leading-tight text-[#102A43]">{mod.label}</span>
                </MotionGlassCard>
              </motion.div>
            )
          })}
        </div>
      </SceneOverlay>
    </>
  )
}
