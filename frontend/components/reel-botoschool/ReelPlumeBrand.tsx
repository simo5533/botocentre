"use client"

/**
 * Marque BotoSchool v8 — enveloppe + plume détourée (sans fond violet)
 */

import Image from "next/image"
import { motion } from "framer-motion"
import { REEL_BRAND, REEL_FALLBACKS } from "@/lib/reel-botoschool/assets"
import { getGlobalProgress } from "@/lib/reel-botoschool/timeline"

const ENVELOPE = REEL_BRAND.letterBackground
const PLUME = REEL_BRAND.plumeIa
const PLUME_WIPE = REEL_BRAND.plumeTransition

/** Fond — enveloppe visible + halo encre */
export function ReelBrandBackground({ elapsedMs = 0 }: { elapsedMs?: number }) {
  const g = getGlobalProgress(elapsedMs)
  const envY = Math.sin(elapsedMs / 3500) * 14
  const envScale = 1 + Math.sin(elapsedMs / 2800) * 0.03

  return (
    <div className="absolute inset-0 overflow-hidden" data-brand-bg aria-hidden>
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 50% 42%, #0a2848 0%, #041428 45%, #010812 100%)",
        }}
      />
      <motion.div
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
        style={{ y: envY, scale: envScale, opacity: 0.52 }}
      >
        <Image
          src={ENVELOPE}
          alt=""
          width={1000}
          height={1000}
          unoptimized
          priority
          className="max-h-[86%] w-auto drop-shadow-[0_0_48px_rgba(56,189,248,0.25)]"
          onError={(e) => {
            ;(e.target as HTMLImageElement).src = REEL_FALLBACKS.envelope
          }}
        />
      </motion.div>
      <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-40" aria-hidden>
        <motion.path
          d="M 100 400 Q 540 200 980 720"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="2"
          strokeLinecap="round"
          animate={{ pathLength: 0.2 + g * 0.8, opacity: 0.15 + g * 0.35 }}
          style={{ filter: "drop-shadow(0 0 6px #38BDF8)" }}
        />
      </svg>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(1,8,18,0.65)_100%)]" />
    </div>
  )
}

/** Plume guide unique — une seule plume, pas de doublons */
export function ReelPlumeGuide({ elapsedMs }: { elapsedMs: number }) {
  const g = getGlobalProgress(elapsedMs)

  let xPct = 72
  let yPct = 22
  let rotate = -25
  let size = 240

  if (elapsedMs < 3000) {
    xPct = 58 + g * 8
    yPct = 42
    rotate = -15 + Math.sin(elapsedMs / 400) * 8
    size = 280
  } else if (elapsedMs < 8000) {
    xPct = 78
    yPct = 28
    rotate = -20 + Math.sin(elapsedMs / 500) * 6
  } else if (elapsedMs < 13000) {
    const t = (elapsedMs - 8000) / 5000
    xPct = 78 - t * 40
    yPct = 28 + t * 18
    rotate = -20 + t * 35
    size = 260
  } else if (elapsedMs < 27000) {
    xPct = 18 + Math.sin(elapsedMs / 800) * 5
    yPct = 38
    rotate = 12 + Math.sin(elapsedMs / 600) * 10
    size = 220
  } else {
    xPct = 50
    yPct = 18
    rotate = -8 + Math.sin(elapsedMs / 700) * 5
    size = 300
  }

  return (
    <motion.div
      data-plume-guide
      className="pointer-events-none absolute z-[42]"
      style={{ left: `${xPct}%`, top: `${yPct}%`, x: "-50%", y: "-50%" }}
      animate={{ rotate }}
      transition={{ type: "spring", stiffness: 80, damping: 20 }}
    >
      <Image
        src={PLUME}
        alt=""
        width={size}
        height={size}
        unoptimized
        priority
        style={{
          width: size,
          height: "auto",
          filter: "drop-shadow(0 0 24px rgba(56,189,248,0.9)) drop-shadow(0 0 48px rgba(125,211,252,0.5))",
        }}
        onError={(e) => {
          ;(e.target as HTMLImageElement).src = REEL_FALLBACKS.plumeHero
        }}
      />
      <motion.div
        className="absolute left-[-100px] top-[55%] h-[3px] w-[200px] rounded-full bg-gradient-to-r from-transparent to-cyan-300"
        animate={{ opacity: [0.4, 1, 0.4], scaleX: [0.7, 1.2, 0.7] }}
        transition={{ duration: 1.2, repeat: Number.POSITIVE_INFINITY }}
        style={{ boxShadow: "0 0 16px rgba(56,189,248,0.8)" }}
      />
    </motion.div>
  )
}

/** Transition — plume détourée balaie l'écran */
export function ReelPlumeFullSweep({ progress }: { progress: number }) {
  if (progress <= 0 || progress >= 1) return null
  const x = -200 + progress * 1480
  const flash = Math.sin(progress * Math.PI)

  return (
    <div className="pointer-events-none absolute inset-0 z-[58] overflow-hidden">
      <motion.div className="absolute inset-0 bg-cyan-400/15" style={{ opacity: flash * 0.4 }} />
      <motion.div
        className="absolute top-[34%] h-[4px] w-[600px] rounded-full bg-gradient-to-r from-transparent via-cyan-200 to-white"
        style={{
          left: x - 300,
          opacity: 0.6 + flash * 0.4,
          boxShadow: "0 0 40px rgba(56,189,248,0.9)",
        }}
      />
      <motion.div className="absolute" style={{ left: x - 110, top: "28%" }}>
        <Image
          src={PLUME_WIPE}
          alt=""
          width={220}
          height={220}
          unoptimized
          style={{
            width: 220,
            height: "auto",
            rotate: `${-28 + progress * 24}deg`,
            filter: "drop-shadow(0 0 32px rgba(56,189,248,1))",
          }}
        />
      </motion.div>
    </div>
  )
}

/** Carte papier — sans watermark plume */
export function ReelLetterCard({
  children,
  className = "",
  glow = false,
}: {
  children: React.ReactNode
  className?: string
  glow?: boolean
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border-2 border-[#1D6FFF]/20 bg-gradient-to-br from-white via-[#f8fbff] to-[#eef6ff] text-[#102A43] shadow-[0_12px_40px_rgba(29,111,255,0.2)] ${glow ? "ring-2 ring-cyan-400/50 shadow-[0_0_36px_rgba(56,189,248,0.4)]" : ""} ${className}`}
    >
      {children}
    </div>
  )
}
