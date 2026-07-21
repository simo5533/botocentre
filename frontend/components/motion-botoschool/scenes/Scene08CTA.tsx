"use client"

/**
 * SCÈNE 8 — 57s à 60s
 * Logo structuré + CTA final (sans duplication du nom sous le logo)
 * Voix-off : « BotoSchool, la solution intelligente pour digitaliser votre école. »
 */

import { motion } from "framer-motion"
import { SceneOverlay } from "../SceneHeadline"
import { MotionBrandLogo } from "../MotionBrandLogo"
import { ArrowRight } from "lucide-react"

type Scene08CTAProps = {
  progress: number
}

export function Scene08CTA({ progress }: Scene08CTAProps) {
  const logoProgress = Math.min(progress / 0.4, 1)
  const textProgress = Math.max(0, Math.min((progress - 0.2) / 0.35, 1))
  const ctaProgress = Math.max(0, Math.min((progress - 0.35) / 0.4, 1))

  return (
    <SceneOverlay>
      <div className="flex max-w-[920px] flex-col items-center gap-9 px-12 text-center">
        <motion.div
          initial={false}
          animate={{
            opacity: logoProgress,
            scale: 0.88 + logoProgress * 0.12,
            y: (1 - logoProgress) * 24,
          }}
        >
          <MotionBrandLogo variant="cta" />
        </motion.div>

        <motion.p
          initial={false}
          animate={{ opacity: textProgress, y: (1 - textProgress) * 16 }}
          className="text-[34px] font-semibold leading-snug text-[#102A43]"
        >
          Digitalisez votre école dès aujourd&apos;hui
        </motion.p>

        <motion.div
          initial={false}
          animate={{
            opacity: ctaProgress,
            y: (1 - ctaProgress) * 28,
            scale: 0.94 + ctaProgress * 0.06,
          }}
        >
          <div className="flex items-center gap-3 rounded-full bg-gradient-to-r from-[#1D6FFF] to-[#2563EB] px-11 py-5 text-[26px] font-bold text-white shadow-[0_8px_32px_rgba(29,111,255,0.45)]">
            Demander une démonstration
            <ArrowRight className="h-7 w-7 shrink-0" />
          </div>
        </motion.div>
      </div>
    </SceneOverlay>
  )
}
