"use client"

/**
 * SCÈNE 1 — 0s à 5s
 * Logo BotoSchool + tagline
 * Voix-off : « Découvrez BotoSchool, le portail intelligent conçu pour moderniser la gestion des écoles privées. »
 */

import { motion } from "framer-motion"
import { SceneOverlay } from "../SceneHeadline"
import { MotionBrandLogo } from "../MotionBrandLogo"

type Scene01IntroProps = {
  progress: number
}

export function Scene01Intro({ progress }: Scene01IntroProps) {
  const logoOpacity = Math.min(progress / 0.35, 1)
  const textOpacity = Math.max(0, Math.min((progress - 0.25) / 0.35, 1))

  return (
    <SceneOverlay>
      <div className="flex flex-col items-center gap-8 px-20 text-center">
        <motion.div
          initial={false}
          animate={{
            opacity: logoOpacity,
            scale: 0.85 + logoOpacity * 0.15,
            filter: `blur(${(1 - logoOpacity) * 8}px)`,
          }}
          transition={{ duration: 0.3 }}
        >
          <MotionBrandLogo variant="intro" priority />
        </motion.div>

        <motion.div
          initial={false}
          animate={{ opacity: textOpacity, y: (1 - textOpacity) * 24 }}
          transition={{ duration: 0.3 }}
          className="space-y-4"
        >
          <h1 className="text-[72px] font-bold tracking-tight text-[#102A43]">BotoSchool</h1>
          <p className="max-w-[900px] text-[32px] font-medium leading-snug text-[#0B3A67]/90">
            Le portail intelligent pour les écoles privées au Maroc
          </p>
        </motion.div>
      </div>
    </SceneOverlay>
  )
}
