"use client"

/**
 * SCÈNE 5 — 32s à 42s
 * Fonctions intelligentes premium
 * Voix-off : « BotoSchool intègre des fonctions intelligentes… »
 */

import { MotionGlassCard } from "../MotionGlassCard"
import { SceneHeadline, SceneOverlay } from "../SceneHeadline"
import { motion } from "framer-motion"
import {
  Brain,
  CalendarClock,
  Compass,
  Database,
  FileSpreadsheet,
  Sparkles,
} from "lucide-react"

const FEATURES = [
  { icon: Database, label: "Création automatique de base de données école", highlight: true },
  { icon: Brain, label: "Synchronisation Massar" },
  { icon: CalendarClock, label: "Emploi du temps automatique" },
  { icon: Compass, label: "Orientation & concours" },
  { icon: FileSpreadsheet, label: "Export bulletins vers Excel" },
]

type Scene05IntelligentProps = {
  progress: number
}

export function Scene05Intelligent({ progress }: Scene05IntelligentProps) {
  return (
    <>
      <SceneHeadline title="Des fonctions intelligentes pensées pour les écoles" />
      <SceneOverlay className="pt-28">
        <div className="mx-auto grid max-w-[1500px] grid-cols-2 gap-6 px-20">
          {FEATURES.slice(0, 4).map((feat, i) => {
            const delay = i * 0.1
            const cardProgress = Math.max(0, Math.min((progress - delay) / 0.35, 1))
            const Icon = feat.icon

            return (
              <motion.div
                key={feat.label}
                initial={false}
                animate={{
                  opacity: cardProgress,
                  y: (1 - cardProgress) * 30,
                  scale: 0.92 + cardProgress * 0.08,
                }}
              >
                <MotionGlassCard
                  glow={feat.highlight}
                  className={`relative flex h-[180px] flex-col justify-between p-6 ${
                    feat.highlight ? "border-[#1D6FFF]/40 bg-[#1D6FFF]/10" : ""
                  }`}
                >
                  {feat.highlight ? (
                    <motion.div
                      className="absolute -right-2 -top-2 rounded-full bg-[#1D6FFF] p-2"
                      animate={{ rotate: [0, 15, -15, 0] }}
                      transition={{ duration: 2, repeat: Number.POSITIVE_INFINITY }}
                    >
                      <Sparkles className="h-5 w-5 text-white" />
                    </motion.div>
                  ) : null}
                  <div className="w-fit rounded-xl bg-[#2563EB]/10 p-3">
                    <Icon className="h-9 w-9 text-[#2563EB]" strokeWidth={1.5} />
                  </div>
                  <p className="text-[20px] font-semibold leading-snug text-[#102A43]">{feat.label}</p>
                </MotionGlassCard>
              </motion.div>
            )
          })}
          <motion.div
            className="col-span-2 flex justify-center"
            initial={false}
            animate={{
              opacity: Math.max(0, Math.min((progress - 0.4) / 0.35, 1)),
              y: (1 - Math.max(0, Math.min((progress - 0.4) / 0.35, 1))) * 30,
            }}
          >
            <MotionGlassCard className="flex h-[160px] w-[520px] flex-col justify-between p-6">
              <div className="w-fit rounded-xl bg-[#2563EB]/10 p-3">
                <FileSpreadsheet className="h-9 w-9 text-[#2563EB]" strokeWidth={1.5} />
              </div>
              <p className="text-[20px] font-semibold leading-snug text-[#102A43]">
                {FEATURES[4].label}
              </p>
            </MotionGlassCard>
          </motion.div>
        </div>
      </SceneOverlay>
    </>
  )
}
