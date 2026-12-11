"use client"

import Image from "next/image"
import { motion } from "framer-motion"
import type { LucideIcon } from "lucide-react"
import { Check } from "lucide-react"
import { getGlobalProgress } from "@/lib/reel-botoschool/timeline"
import { REEL_BRAND, REEL_FALLBACKS } from "@/lib/reel-botoschool/assets"
import { seg } from "@/lib/reel-botoschool/motion"

const PLUME_SRC = REEL_BRAND.plumeIa
const PLUME_WIPE = REEL_BRAND.plumeTransition
const PLUME_FALLBACK = REEL_FALLBACKS.plumeHero

/** Fond premium — grille, particules, halos, enveloppe graphique parallax */
export function ReelPremiumBackground({ elapsedMs = 0 }: { elapsedMs?: number }) {
  const drift = getGlobalProgress(elapsedMs) * 48
  const pulse = 1 + Math.sin(elapsedMs / 380) * 0.025
  const letterY = Math.sin(elapsedMs / 3200) * 22
  const introBoost = elapsedMs < 3000 ? 0.06 : elapsedMs >= 27000 ? 0.08 : 0
  const letterOpacity = 0.09 + Math.sin(elapsedMs / 5000) * 0.025 + introBoost
  const letterScale = 1.08 + introBoost * 0.4 + Math.sin(elapsedMs / 4000) * 0.03

  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden>
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 110% 55% at 50% 12%, rgba(29,111,255,0.32) 0%, transparent 52%), " +
            "radial-gradient(ellipse 50% 35% at 12% 68%, rgba(56,189,248,0.12) 0%, transparent 50%), " +
            "radial-gradient(ellipse 45% 30% at 88% 42%, rgba(125,211,252,0.08) 0%, transparent 45%), " +
            "linear-gradient(175deg, #010812 0%, #041428 22%, #082B50 52%, #0B3A67 78%, #020918 100%)",
        }}
      />
      <motion.div
        className="pointer-events-none absolute left-1/2 top-[18%] h-[560px] w-[560px] -translate-x-1/2 rounded-full bg-cyan-400/12 blur-[130px]"
        animate={{ scale: pulse, opacity: [0.35, 0.7, 0.35] }}
        transition={{ duration: 3.8, repeat: Number.POSITIVE_INFINITY }}
      />
      <motion.div
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
        style={{ y: letterY, opacity: letterOpacity, scale: letterScale }}
      >
        <Image
          src={REEL_BRAND.letterBackground}
          alt=""
          width={920}
          height={920}
          unoptimized
          className="max-h-[92%] w-auto blur-[2px]"
          onError={(e) => {
            ;(e.target as HTMLImageElement).src = REEL_FALLBACKS.letter
          }}
        />
      </motion.div>
      <motion.div
        className="absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(56,189,248,0.55) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.55) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
          y: drift,
        }}
      />
      {Array.from({ length: 28 }).map((_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full bg-cyan-300/50"
          style={{
            left: `${(i * 19) % 100}%`,
            top: `${(i * 27) % 100}%`,
            width: i % 4 === 0 ? 3 : 2,
            height: i % 4 === 0 ? 3 : 2,
          }}
          animate={{
            y: [0, -36 - (i % 6) * 10, 0],
            opacity: [0.12, 0.8, 0.12],
            x: [0, i % 2 ? 14 : -14, 0],
          }}
          transition={{ duration: 2.2 + (i % 5) * 0.4, repeat: Number.POSITIVE_INFINITY, delay: i * 0.12 }}
        />
      ))}
      <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-25" aria-hidden>
        <motion.line x1="0" y1="420" x2="1080" y2="520" stroke="#38BDF8" strokeWidth="1.5" strokeDasharray="4 8" animate={{ opacity: [0.15, 0.45, 0.15] }} transition={{ duration: 3, repeat: Number.POSITIVE_INFINITY }} />
        <motion.line x1="120" y1="0" x2="960" y2="1920" stroke="#1D6FFF" strokeWidth="1.5" strokeDasharray="6 10" animate={{ opacity: [0.1, 0.35, 0.1] }} transition={{ duration: 4, repeat: Number.POSITIVE_INFINITY, delay: 0.5 }} />
      </svg>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(1,8,18,0.58)_100%)]" />
    </div>
  )
}

/** Transition plume entre scènes — trait cyan + plume, SANS masque noir */
export function ReelPlumePushTransition({ progress }: { progress: number }) {
  if (progress <= 0 || progress >= 1) return null
  const x = -200 + progress * 1480
  const flash = Math.sin(progress * Math.PI)

  return (
    <div className="pointer-events-none absolute inset-0 z-[55] overflow-hidden">
      <motion.div
        className="absolute top-[36%] h-[5px] w-[640px] rounded-full bg-gradient-to-r from-transparent via-cyan-300 to-white"
        style={{
          left: x - 320,
          opacity: 0.55 + flash * 0.45,
          boxShadow: "0 0 48px rgba(56,189,248,0.95), 0 0 96px rgba(29,111,255,0.45)",
        }}
      />
      <motion.div className="absolute z-[56]" style={{ left: x - 95, top: "32%", rotate: -26 + progress * 18 }}>
        <PlumeImg size={165} rotate={-22} glow={0.9 + flash * 0.5} />
        <div className="absolute left-[-260px] top-1/2 h-[3px] w-[500px] -translate-y-1/2 rounded-full bg-gradient-to-r from-transparent via-cyan-400/80 to-transparent blur-[1px]" />
      </motion.div>
      <motion.div className="absolute inset-0 bg-cyan-400/10" style={{ opacity: flash * 0.35 }} />
    </div>
  )
}

/** @deprecated — masque noir ; utiliser ReelPlumePushTransition */
export function ReelPlumeSceneWipe({ progress }: { progress: number }) {
  return <ReelPlumePushTransition progress={progress} />
}

function PlumeImg({ size = 160, rotate = 0, glow = 1, wipe = false }: { size?: number; rotate?: number; glow?: number; wipe?: boolean }) {
  const src = wipe ? PLUME_WIPE : PLUME_SRC
  const fallback = wipe ? REEL_FALLBACKS.plumeTransition : REEL_FALLBACKS.plumeHero
  return (
    <motion.div style={{ rotate }} animate={{ filter: `drop-shadow(0 0 ${28 * glow}px rgba(56,189,248,0.95)) drop-shadow(0 0 ${56 * glow}px rgba(29,111,255,0.55))` }}>
      <Image src={src} alt="" width={size} height={size} unoptimized style={{ width: size, height: "auto" }} onError={(e) => { (e.target as HTMLImageElement).src = fallback }} />
    </motion.div>
  )
}

/** Plume signature — modes du brief : wipe · suck · connect · validate · drawLogo */
export function ReelPlume({
  progress,
  mode = "wipe",
  className = "",
}: {
  progress: number
  mode?: "wipe" | "suck" | "connect" | "validate" | "drawLogo" | "orbit"
  className?: string
}) {
  if (progress <= 0) return null

  if (mode === "wipe") {
    const x = -160 + progress * 1320
    return (
      <div className={`pointer-events-none absolute z-40 ${className}`} style={{ left: x, top: "36%" }}>
        <PlumeImg size={200} rotate={-22 + progress * 18} glow={0.9 + progress * 0.5} wipe />
        <motion.div className="absolute left-[-240px] top-1/2 h-[4px] w-[480px] -translate-y-1/2 rounded-full bg-gradient-to-r from-transparent via-cyan-400 to-cyan-200" animate={{ opacity: [0.6, 1, 0.7], scaleX: [0.8, 1.15, 1] }} transition={{ duration: 0.25, repeat: Number.POSITIVE_INFINITY }} />
      </div>
    )
  }

  if (mode === "suck") {
    const spin = progress * 360
    const scale = 0.9 + progress * 0.35
    return (
      <div className={`pointer-events-none absolute left-1/2 top-[46%] z-40 -translate-x-1/2 -translate-y-1/2 ${className}`}>
        <motion.div animate={{ rotate: spin, scale, opacity: 0.7 + progress * 0.3 }}>
          <PlumeImg size={180 + progress * 50} rotate={-35} glow={1.3} />
        </motion.div>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <motion.div
            key={i}
            className="absolute left-1/2 top-1/2 h-1.5 w-1.5 rounded-full bg-cyan-300"
            animate={{
              x: Math.cos((i / 6) * Math.PI * 2 + progress * 4) * (180 - progress * 140),
              y: Math.sin((i / 6) * Math.PI * 2 + progress * 4) * (180 - progress * 140),
              opacity: [0.9, 0.2],
              scale: [1.2, 0.3],
            }}
            transition={{ duration: 0.5, repeat: Number.POSITIVE_INFINITY, delay: i * 0.08 }}
          />
        ))}
        <motion.div className="absolute left-1/2 top-1/2 h-[220px] w-[220px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-cyan-400/40" animate={{ scale: [1.2, 0.6], opacity: [0.5, 0] }} transition={{ duration: 0.8, repeat: Number.POSITIVE_INFINITY }} />
      </div>
    )
  }

  if (mode === "connect") {
    const t = progress
    const cardYs = [680, 880, 1080]
    const segIdx = Math.min(Math.floor(t * 3), 2)
    const localT = Math.min((t * 3) % 1, 1)
    const fromY = segIdx === 0 ? 600 : cardYs[segIdx - 1]
    const toY = cardYs[segIdx]
    const px = 540
    const py = fromY + (toY - fromY) * localT

    return (
      <div className={`pointer-events-none absolute inset-0 z-[35] ${className}`}>
        <svg className="absolute inset-0 h-full w-full">
          {cardYs.map((y, i) => {
            const drawn = seg(t, i / 3, (i + 1) / 3)
            return (
              <motion.path
                key={i}
                d={`M 540 600 L 540 ${y}`}
                fill="none"
                stroke="#38BDF8"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray="6 4"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: drawn, opacity: drawn * 0.95 }}
                style={{ filter: "drop-shadow(0 0 8px #38BDF8)" }}
              />
            )
          })}
        </svg>
        <div className="absolute z-40" style={{ left: px - 80, top: py - 80 }}>
          <PlumeImg size={140} rotate={-20 + localT * 40} glow={1.1} />
          <div className="absolute left-[60px] top-[55%] h-[3px] w-[100px] rounded-full bg-gradient-to-r from-cyan-300 to-transparent shadow-[0_0_14px_#38BDF8]" />
        </div>
      </div>
    )
  }

  if (mode === "validate") {
    return (
      <div className={`pointer-events-none absolute z-40 ${className}`} style={{ opacity: progress }}>
        <motion.div animate={{ x: [0, 60], opacity: [1, 0] }} transition={{ duration: 0.35 }}>
          <PlumeImg size={90} rotate={-40} glow={0.9} />
          <div className="absolute left-[40px] top-[50%] h-[3px] w-[80px] -translate-y-1/2 rounded-full bg-gradient-to-r from-cyan-400 to-transparent shadow-[0_0_12px_#38BDF8]" />
        </motion.div>
      </div>
    )
  }

  if (mode === "drawLogo" || mode === "orbit") {
    const angle = progress * Math.PI * 2 - Math.PI / 2
    const r = 210
    const cx = 540
    const cy = 680
    const px = cx + Math.cos(angle) * r - 75
    const py = cy + Math.sin(angle) * r * 0.52 - 75

    return (
      <div className={`pointer-events-none absolute inset-0 z-40 ${className}`}>
        <svg className="absolute inset-0 h-full w-full">
          <motion.path
            d={`M ${cx + r} ${cy} A ${r} ${r * 0.52} 0 1 1 ${cx - r} ${cy} A ${r} ${r * 0.52} 0 1 1 ${cx + r} ${cy}`}
            fill="none"
            stroke="#38BDF8"
            strokeWidth="2.5"
            strokeDasharray="8 5"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: progress, opacity: progress * 0.9 }}
            style={{ filter: "drop-shadow(0 0 12px #38BDF8)" }}
          />
        </svg>
        <div className="absolute" style={{ left: px, top: py }}>
          <PlumeImg size={150} rotate={(angle * 180) / Math.PI + 95} glow={1.15} />
        </div>
      </div>
    )
  }

  return null
}

export function ReelGlass({
  children,
  className = "",
  glow = false,
  bright = false,
  variant = "glass",
}: {
  children: React.ReactNode
  className?: string
  glow?: boolean
  bright?: boolean
  variant?: "glass" | "dark" | "bright"
}) {
  const v = bright ? "bright" : variant
  const styles = {
    bright: "border-white/30 bg-white/95 text-[#102A43] shadow-[0_12px_40px_rgba(29,111,255,0.28)]",
    dark: "border-cyan-400/30 bg-[#041428]/78 text-white shadow-[0_10px_36px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.08)]",
    glass: "border-white/22 bg-white/12 text-white shadow-[0_8px_32px_rgba(0,0,0,0.38),inset_0_1px_0_rgba(255,255,255,0.12)]",
  }[v]

  return (
    <div className={`rounded-2xl border backdrop-blur-2xl ${styles} ${glow ? "ring-1 ring-cyan-400/45 shadow-[0_0_44px_rgba(56,189,248,0.35)]" : ""} ${className}`}>
      {children}
    </div>
  )
}

export function ReelAnimatedTitle({
  text,
  progress,
  className = "",
  highlightWords = [],
  size = "lg",
}: {
  text: string
  progress: number
  className?: string
  highlightWords?: string[]
  size?: "lg" | "md" | "sm"
}) {
  const words = text.split(/\s+/)
  const sizes = { lg: "text-[68px]", md: "text-[44px]", sm: "text-[36px]" }

  return (
    <h2 className={`font-display font-extrabold leading-[1.05] tracking-tight text-white ${sizes[size]} ${className}`}>
      {words.map((word, i) => {
        const p = seg(progress, i / words.length, (i + 1.2) / words.length)
        const hl = highlightWords.some((h) => word.toLowerCase().includes(h.toLowerCase()))
        return (
          <motion.span
            key={`${word}-${i}`}
            className={`mr-[0.22em] inline-block ${hl ? "text-cyan-300 drop-shadow-[0_0_12px_rgba(56,189,248,0.5)]" : ""}`}
            animate={{ opacity: p, y: (1 - p) * 14, scale: 0.96 + p * 0.04, filter: p > 0.5 ? "blur(0px)" : `blur(${(1 - p) * 4}px)` }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            {word}
          </motion.span>
        )
      })}
    </h2>
  )
}

export function ReelPremiumCard({
  title,
  subtitle,
  icon: Icon,
  color,
  progress,
  badge,
  active = false,
  width = "82%",
}: {
  title: string
  subtitle?: string
  icon: LucideIcon
  color: string
  progress: number
  badge?: string
  active?: boolean
  width?: string
}) {
  const iconP = seg(progress, 0, 0.35)
  const titleP = seg(progress, 0.2, 0.65)
  const subP = seg(progress, 0.45, 1)

  return (
    <motion.div style={{ width }} animate={{ scale: active ? 1.03 : 0.97, opacity: active ? 1 : 0.55 + progress * 0.4 }}>
      <ReelGlass variant="dark" glow={active || progress > 0.7} className="relative flex min-h-[118px] items-center gap-4 px-5 py-4">
        <motion.div className="shrink-0 rounded-xl p-3" style={{ background: `${color}28`, boxShadow: active ? `0 0 24px ${color}44` : undefined }} animate={{ scale: iconP, opacity: iconP }}>
          <Icon className="h-8 w-8" style={{ color }} strokeWidth={2.2} />
        </motion.div>
        <div className="min-w-0 flex-1">
          <motion.p className="text-[30px] font-bold leading-tight" animate={{ opacity: titleP, x: (1 - titleP) * -16 }}>{title}</motion.p>
          {subtitle ? (
            <motion.p className="mt-1 text-[22px] font-medium text-white/72" animate={{ opacity: subP, y: (1 - subP) * 8 }}>{subtitle}</motion.p>
          ) : null}
        </div>
        {badge ? (
          <motion.span className="shrink-0 rounded-full border border-red-400/40 bg-red-500/20 px-2.5 py-1 text-[13px] font-bold text-red-200" animate={{ scale: seg(progress, 0.5, 0.8), opacity: seg(progress, 0.5, 0.75) }}>{badge}</motion.span>
        ) : null}
        {active ? (
          <motion.div className="shrink-0 rounded-full bg-cyan-400/25 p-2" initial={{ scale: 0 }} animate={{ scale: 1 }}>
            <Check className="h-5 w-5 text-cyan-300" strokeWidth={3} />
          </motion.div>
        ) : null}
      </ReelGlass>
    </motion.div>
  )
}

/** Assistant Boto — glow · floating · micro-réaction */
export function ReelBotoAssistant({ show, progress = 1, size = 56, className = "", react = false, lookDir = 0 }: {
  show: boolean; progress?: number; size?: number; className?: string; react?: boolean; lookDir?: number
}) {
  if (!show) return null
  const floatY = Math.sin(progress * Math.PI * 6) * 5
  const eyeShift = lookDir * 2

  return (
    <motion.div className={`absolute z-[25] ${className}`} initial={{ opacity: 0, scale: 0.65 }} animate={{ opacity: seg(progress, 0, 0.35) * 0.95, scale: 0.86 + seg(progress, 0, 0.5) * 0.14, y: floatY }}>
      <div className="relative rounded-full p-1.5" style={{ boxShadow: "0 0 32px rgba(56,189,248,0.55), 0 0 70px rgba(29,111,255,0.25)" }}>
        <Image src={REEL_BRAND.botoHead} alt="" width={size} height={size} unoptimized className="rounded-full" style={{ width: size, height: size }} onError={(e) => { (e.target as HTMLImageElement).src = REEL_FALLBACKS.botoHead }} />
        <motion.span className="absolute left-[38%] top-[42%] h-1 w-1 rounded-full bg-white/80" animate={{ x: eyeShift }} />
        {react ? <motion.span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full bg-cyan-400" animate={{ scale: [1, 1.5, 1] }} transition={{ duration: 0.5, repeat: 3 }} /> : null}
      </div>
    </motion.div>
  )
}

export function DataFlowLine({ progress }: { progress: number }) {
  const paths = ["M 60 280 Q 540 80 1020 720", "M 180 920 Q 540 480 900 180", "M 540 960 L 540 420", "M 120 540 Q 540 640 960 540"]
  return (
    <svg className="pointer-events-none absolute inset-0 z-10 h-full w-full" aria-hidden>
      {paths.map((d, i) => (
        <motion.path key={d} d={d} fill="none" stroke="url(#flowGrad)" strokeWidth={i === 2 ? 3 : 2.5} strokeLinecap="round" strokeDasharray={i % 2 ? "8 6" : undefined} initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: progress, opacity: progress * 0.9 }} transition={{ duration: 0.4, delay: i * 0.05 }} style={{ filter: "drop-shadow(0 0 4px #38BDF8)" }} />
      ))}
      <defs>
        <linearGradient id="flowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1D6FFF" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="1" />
        </linearGradient>
      </defs>
    </svg>
  )
}

/** Hub — plume dessine les connexions entre rôles */
export function PlatformHub({ progress, activeIndex, plumeDraw = 0 }: { progress: number; activeIndex: number; plumeDraw?: number }) {
  const cx = 540
  const cy = 780
  const nodes = [
    { x: 200, y: 680 },
    { x: 540, y: 560 },
    { x: 880, y: 680 },
    { x: 540, y: 980 },
  ]

  return (
    <svg className="pointer-events-none absolute inset-0 z-[5] h-full w-full" aria-hidden>
      {nodes.map((n, i) => {
        const drawn = seg(plumeDraw > 0 ? plumeDraw : progress, 0.08 + i * 0.12, 0.45 + i * 0.1)
        return (
          <motion.path
            key={i}
            d={`M ${cx} ${cy} Q ${(cx + n.x) / 2} ${(cy + n.y) / 2 - 50} ${n.x} ${n.y}`}
            fill="none"
            stroke="#38BDF8"
            strokeWidth={activeIndex === i ? 3 : 2}
            strokeLinecap="round"
            strokeDasharray="6 4"
            animate={{ pathLength: drawn, opacity: activeIndex === i ? 1 : 0.4 + drawn * 0.4 }}
            style={{ filter: "drop-shadow(0 0 6px rgba(56,189,248,0.8))" }}
          />
        )
      })}
      <motion.circle cx={cx} cy={cy} r="10" fill="#38BDF8" animate={{ opacity: [0.6, 1, 0.6], r: [8, 11, 8] }} transition={{ duration: 1, repeat: Number.POSITIVE_INFINITY }} style={{ filter: "drop-shadow(0 0 8px #38BDF8)" }} />
    </svg>
  )
}

export function NotificationPopup({ label, delay = 0, x, y, show }: { label: string; delay?: number; x: string; y: string; show: boolean }) {
  return (
    <motion.div className="absolute z-20" style={{ left: x, top: y }} initial={{ scale: 0, opacity: 0, y: 20 }} animate={show ? { scale: 1, opacity: 1, y: 0 } : { scale: 0, opacity: 0 }} transition={{ type: "spring", stiffness: 420, damping: 20, delay }}>
      <div className="flex max-w-[280px] items-center gap-2 rounded-[18px] border border-cyan-400/45 bg-[#041428]/88 px-3.5 py-2.5 shadow-[0_0_24px_rgba(56,189,248,0.4)] backdrop-blur-md">
        <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-400" />
        <span className="text-[15px] font-semibold text-white">{label}</span>
      </div>
    </motion.div>
  )
}

export function MicroGlitch({ active }: { active: boolean }) {
  if (!active) return null
  return (
    <motion.div className="pointer-events-none absolute inset-0 z-30 mix-blend-screen" initial={{ opacity: 0 }} animate={{ opacity: [0, 0.3, 0, 0.15, 0] }} transition={{ duration: 0.32 }}>
      <div className="absolute inset-0 bg-cyan-400/18" style={{ transform: "translateX(2px)" }} />
      <div className="absolute inset-0 bg-[#1D6FFF]/12" style={{ transform: "translateX(-2px)" }} />
    </motion.div>
  )
}

export function ReelDashboardMock({ buildProgress }: { buildProgress: number }) {
  const stats = [
    { label: "Élèves", val: "842", delta: "+12" },
    { label: "Absences", val: "12", delta: "−3" },
    { label: "Retards", val: "5", delta: "−2" },
    { label: "Bus live", val: "3", delta: "LIVE" },
  ]
  const students = [
    { name: "Yasmine B.", cls: "3A", status: "Présente", ok: true },
    { name: "Karim M.", cls: "2B", status: "Retard 8 min", ok: false },
    { name: "Salma R.", cls: "4C", status: "Absence justifiée", ok: false },
    { name: "Omar T.", cls: "1A", status: "Présent", ok: true },
  ]

  return (
    <ReelGlass bright glow className="w-[840px] overflow-hidden p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-[#1D6FFF] px-2 py-0.5 text-[10px] font-bold text-white">BS</span>
          <span className="text-[16px] font-bold text-[#1D6FFF]">Dashboard BotoSchool</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[9px] font-bold text-emerald-700">En ligne</span>
          <div className="flex gap-1.5">{[1, 2, 3].map((n) => (<motion.span key={n} className="h-2 w-2 rounded-full bg-cyan-400" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, delay: n * 0.15, repeat: Number.POSITIVE_INFINITY }} />))}</div>
        </div>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {stats.map((s, i) => {
          const p = seg(buildProgress, i * 0.06, 0.28 + i * 0.08)
          return (
            <motion.div key={s.label} className="rounded-xl border border-[#1D6FFF]/15 bg-gradient-to-br from-[#1D6FFF]/12 to-cyan-400/10 p-2.5" animate={{ opacity: p, y: (1 - p) * 12 }}>
              <p className="text-[10px] font-semibold text-[#64748B]">{s.label}</p>
              <div className="flex items-baseline gap-1">
                <p className="text-[22px] font-black text-[#102A43]">{s.val}</p>
                <span className="text-[9px] font-bold text-cyan-600">{s.delta}</span>
              </div>
            </motion.div>
          )
        })}
      </div>
      <div className="mt-3 grid grid-cols-5 gap-2">
        <motion.div className="col-span-3 h-[140px] rounded-xl border border-[#1D6FFF]/10 bg-[#041428]/06 p-2" animate={{ opacity: seg(buildProgress, 0.28, 0.65) }}>
          <p className="mb-1 text-[9px] font-bold text-[#64748B]">Présence — semaine</p>
          <div className="flex h-[calc(100%-16px)] items-end gap-1">{[52, 68, 45, 82, 58, 91, 74].map((h, i) => (<motion.div key={i} className="flex-1 rounded-t-md bg-gradient-to-t from-[#1D6FFF] to-cyan-400" style={{ height: `${h}%` }} animate={{ scaleY: seg(buildProgress, 0.32 + i * 0.03, 0.75) }} />))}</div>
        </motion.div>
        <motion.div className="col-span-2 flex flex-col gap-1" animate={{ opacity: seg(buildProgress, 0.4, 0.75) }}>
          <p className="text-[9px] font-bold text-[#64748B]">Calendrier</p>
          <div className="grid grid-cols-7 gap-0.5 text-center text-[7px] font-bold text-[#94A3B8]">
            {["L", "M", "M", "J", "V", "S", "D"].map((d) => (<span key={d}>{d}</span>))}
          </div>
          <div className="grid grid-cols-7 gap-0.5">
            {Array.from({ length: 14 }).map((_, i) => (
              <div key={i} className={`h-3 rounded text-[6px] leading-3 ${i === 8 ? "bg-[#1D6FFF] text-white font-bold" : "bg-white/50 text-[#64748B]"}`}>{i + 1}</div>
            ))}
          </div>
        </motion.div>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <motion.div className="rounded-xl border border-cyan-400/15 bg-cyan-400/08 p-2" animate={{ opacity: seg(buildProgress, 0.45, 0.85) }}>
          <p className="mb-1.5 text-[9px] font-bold text-[#64748B]">Élèves — aujourd'hui</p>
          {students.map((st, i) => (
            <motion.div key={st.name} className="mb-1 flex items-center gap-1.5 rounded-lg bg-white/60 px-1.5 py-1" animate={{ opacity: seg(buildProgress, 0.48 + i * 0.05, 0.88) }}>
              <span className={`h-1.5 w-1.5 rounded-full ${st.ok ? "bg-emerald-400" : "bg-orange-400"}`} />
              <span className="flex-1 truncate text-[8px] font-semibold text-[#102A43]">{st.name}</span>
              <span className="text-[7px] text-[#64748B]">{st.cls}</span>
              <span className={`text-[7px] font-bold ${st.ok ? "text-emerald-600" : "text-orange-600"}`}>{st.status}</span>
            </motion.div>
          ))}
        </motion.div>
        <motion.div className="flex flex-col gap-1" animate={{ opacity: seg(buildProgress, 0.52, 0.9) }}>
          {["Notif parent envoyée ✓", "Bus A — 5 min", "Bulletin validé", "Réunion 14h"].map((t, i) => (
            <motion.div key={t} className="flex items-center gap-1.5 rounded-lg bg-cyan-400/12 px-2 py-1.5 text-[9px] font-semibold text-[#0B3A67]" animate={{ x: seg(buildProgress, 0.55 + i * 0.04, 0.92) * 0 }}>
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />{t}
            </motion.div>
          ))}
        </motion.div>
      </div>
      <motion.div className="mt-2 h-[68px] rounded-xl border border-orange-400/20 bg-gradient-to-r from-orange-400/12 to-cyan-400/12 p-2" animate={{ opacity: seg(buildProgress, 0.62, 1) }}>
        <div className="flex items-center gap-2 text-[10px] font-bold text-[#0B3A67]">
          <span className="rounded bg-[#1D6FFF] px-1.5 py-0.5 text-[8px] text-white">LIVE</span>
          Transport — 3 bus en route
          <span className="ml-auto text-[8px] text-cyan-600">GPS actif</span>
        </div>
        <div className="relative mt-1.5 h-7 rounded-lg bg-white/70">
          <div className="absolute inset-y-1 left-2 right-2 rounded bg-[#1D6FFF]/10" />
          {[0.2, 0.45, 0.72].map((pos, i) => (
            <motion.div key={i} className="absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-cyan-400 shadow-[0_0_6px_#38BDF8]" style={{ left: `${pos * 100}%` }} animate={{ x: i === 1 ? [0, 30, 0] : 0 }} transition={{ duration: 2, repeat: Number.POSITIVE_INFINITY, delay: i * 0.3 }} />
          ))}
        </div>
      </motion.div>
    </ReelGlass>
  )
}

/** Mini UI inline pour cartes plateforme — pas de placeholder blanc */
export function ReelUiMiniMock({ variant, progress = 1 }: { variant: "admin" | "parent" | "teacher" | "student" | "transport"; progress?: number }) {
  const p = progress
  const bar = (w: string, h = "h-2") => (
    <motion.div className={`${h} rounded-full bg-[#1D6FFF]/20`} animate={{ scaleX: p }} style={{ width: w, transformOrigin: "left" }} />
  )

  if (variant === "admin") {
    return (
      <div className="space-y-1.5 p-1">
        <div className="flex gap-1">{["842", "12", "5"].map((v) => (<div key={v} className="flex-1 rounded bg-[#1D6FFF]/12 p-1 text-center text-[8px] font-black text-[#1D6FFF]">{v}</div>))}</div>
        <div className="flex h-8 items-end gap-0.5">{[40, 65, 45, 80, 55].map((h, i) => (<div key={i} className="flex-1 rounded-t bg-gradient-to-t from-[#1D6FFF] to-cyan-400" style={{ height: `${h * p}%` }} />))}</div>
        {bar("90%")}
      </div>
    )
  }
  if (variant === "parent") {
    return (
      <div className="space-y-1 p-1">
        {["Absence signalée", "Bus à 5 min", "Note publiée"].map((t, i) => (
          <motion.div key={t} className="flex items-center gap-1 rounded bg-cyan-400/15 px-1.5 py-1 text-[7px] font-semibold text-cyan-100" animate={{ opacity: seg(p, i * 0.2, i * 0.2 + 0.5) }}>
            <span className="h-1 w-1 rounded-full bg-cyan-400" />{t}
          </motion.div>
        ))}
      </div>
    )
  }
  if (variant === "teacher") {
    return (
      <div className="space-y-1 p-1">
        <p className="text-[7px] font-bold text-white/60">Groupe 3A — 28 élèves</p>
        {[["Yasmine", "16/20"], ["Karim", "14/20"], ["Salma", "18/20"]].map(([n, g]) => (
          <div key={n} className="flex justify-between text-[7px] font-semibold text-white/85"><span>{n}</span><span className="text-cyan-300">{g}</span></div>
        ))}
      </div>
    )
  }
  if (variant === "student") {
    return (
      <div className="space-y-1 p-1">
        <div className="rounded bg-[#1D6FFF]/20 px-1.5 py-0.5 text-[7px] font-bold text-cyan-200">Moyenne 15.2/20</div>
        {[["Maths", "16"], ["Français", "14"], ["Sciences", "17"]].map(([s, n]) => (
          <div key={s} className="flex items-center gap-1"><span className="w-10 text-[7px] text-white/70">{s}</span><div className="h-1.5 flex-1 rounded-full bg-white/10"><div className="h-full rounded-full bg-cyan-400" style={{ width: `${Number(n) * 5 * p}%` }} /></div></div>
        ))}
      </div>
    )
  }
  return (
    <div className="relative p-1">
      <div className="h-6 rounded bg-white/15">
        <motion.div className="absolute top-3 h-2 w-2 rounded-full bg-orange-400 shadow-[0_0_4px_#FB923C]" animate={{ left: [`${20 * p}%`, `${70 * p}%`] }} transition={{ duration: 1.8, repeat: Number.POSITIVE_INFINITY, repeatType: "reverse" }} />
      </div>
      <p className="mt-1 text-[7px] font-bold text-orange-300">Bus A · 5 min · GPS</p>
    </div>
  )
}

/** Mots flottants chaos — scène 1 */
export function ReelFloatingTags({ tags, ms }: { tags: string[]; ms: number }) {
  const positions = [
    { x: "18%", y: "22%", r: -8 },
    { x: "72%", y: "18%", r: 6 },
    { x: "78%", y: "48%", r: -4 },
    { x: "14%", y: "52%", r: 10 },
    { x: "48%", y: "38%", r: -6 },
    { x: "62%", y: "72%", r: 8 },
  ]

  return (
    <>
      {tags.map((tag, i) => {
        const p = seg(ms, i * 280, i * 280 + 400)
        const pos = positions[i] ?? positions[0]
        const hl = ["WhatsApp", "Excel", "papiers"].includes(tag)
        return (
          <motion.span
            key={tag}
            className={`absolute rounded-full border px-3 py-1 text-[15px] font-bold backdrop-blur-sm ${hl ? "border-cyan-400/50 bg-cyan-400/15 text-cyan-200" : "border-white/20 bg-white/10 text-white/90"}`}
            style={{ left: pos.x, top: pos.y, rotate: pos.r, zIndex: 5 + i }}
            animate={{ opacity: p, scale: p, y: Math.sin(ms / 300 + i) * 6 }}
          >
            {tag}
          </motion.span>
        )
      })}
    </>
  )
}
