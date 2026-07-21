"use client"

/**
 * SCÈNE 7 — 50s à 57s
 * Montage rapide bénéfices
 * Voix-off : « Résultat : une école mieux pilotée… »
 */

import { MotionGlassCard } from "../MotionGlassCard"
import { SceneHeadline, SceneOverlay } from "../SceneHeadline"
import { motion } from "framer-motion"
import { CheckCircle2, Clock, MessageSquare, Sparkles, TrendingUp } from "lucide-react"

const BENEFITS = [
  { icon: Clock, label: "Gain de temps", color: "#1D6FFF" },
  { icon: CheckCircle2, label: "Moins d'erreurs", color: "#38BDF8" },
  { icon: MessageSquare, label: "Meilleure communication", color: "#60A5FA" },
  { icon: Sparkles, label: "Image moderne de l'école", color: "#7DD3FC" },
  { icon: TrendingUp, label: "Pilotage clair", color: "#1D6FFF" },
]

type Scene07BenefitsProps = {
  progress: number
}

export function Scene07Benefits({ progress }: Scene07BenefitsProps) {
  return (
    <>
      <SceneHeadline title="Une école mieux organisée, plus moderne, plus performante" />
      <SceneOverlay className="pt-36">
        <div className="flex flex-wrap items-center justify-center gap-5 px-16">
          {BENEFITS.map((benefit, i) => {
            const delay = i * 0.12
            const cardProgress = Math.max(0, Math.min((progress - delay) / 0.25, 1))
            const Icon = benefit.icon

            return (
              <motion.div
                key={benefit.label}
                initial={false}
                animate={{
                  opacity: cardProgress,
                  scale: 0.8 + cardProgress * 0.2,
                  rotate: (1 - cardProgress) * (i % 2 === 0 ? -5 : 5),
                }}
              >
                <MotionGlassCard glow className="flex items-center gap-4 px-8 py-5">
                  <div
                    className="rounded-xl p-3"
                    style={{ background: `${benefit.color}22` }}
                  >
                    <Icon className="h-8 w-8" style={{ color: benefit.color }} strokeWidth={1.5} />
                  </div>
                  <span className="text-[26px] font-bold text-[#102A43]">{benefit.label}</span>
                </MotionGlassCard>
              </motion.div>
            )
          })}
        </div>
      </SceneOverlay>
    </>
  )
}
