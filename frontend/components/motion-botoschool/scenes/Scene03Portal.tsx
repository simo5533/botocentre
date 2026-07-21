"use client"

/**
 * SCÈNE 3 — 12s à 20s
 * Dashboard central + 4 espaces connectés
 * Voix-off : « BotoSchool connecte l'administration, les professeurs, les parents et les élèves… »
 */

import { MotionGlassCard } from "../MotionGlassCard"
import { SceneHeadline, SceneOverlay } from "../SceneHeadline"
import { motion } from "framer-motion"
import { Building2, GraduationCap, LayoutDashboard, Users } from "lucide-react"
import Image from "next/image"
import { PORTAL_DASHBOARD_DECO_SRC } from "@/lib/portal-brand"

const ACTORS = [
  { icon: Building2, label: "Administration", angle: -90, color: "#1D6FFF" },
  { icon: GraduationCap, label: "Professeurs", angle: 0, color: "#60A5FA" },
  { icon: Users, label: "Parents", angle: 90, color: "#38BDF8" },
  { icon: LayoutDashboard, label: "Élèves", angle: 180, color: "#7DD3FC" },
]

const RADIUS = 280

type Scene03PortalProps = {
  progress: number
}

export function Scene03Portal({ progress }: Scene03PortalProps) {
  const hubProgress = Math.min(progress / 0.3, 1)
  const linesProgress = Math.max(0, Math.min((progress - 0.2) / 0.4, 1))

  return (
    <>
      <SceneHeadline title="Un seul portail. Tous les acteurs connectés." />
      <SceneOverlay className="pt-16">
        <div className="relative h-[600px] w-[900px]">
          {/* Hub dashboard central */}
          <motion.div
            className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2"
            initial={false}
            animate={{
              opacity: hubProgress,
              scale: 0.7 + hubProgress * 0.3,
              filter: `blur(${(1 - hubProgress) * 6}px)`,
            }}
          >
            <MotionGlassCard glow className="flex h-[280px] w-[420px] flex-col overflow-hidden">
              <div className="flex items-center gap-3 border-b border-white/10 px-6 py-4">
                <LayoutDashboard className="h-6 w-6 text-[#2563EB]" />
                <span className="text-xl font-semibold text-[#102A43]">Dashboard BotoSchool</span>
              </div>
              <div className="relative flex-1 p-4">
                <div className="grid grid-cols-3 gap-2">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <div key={n} className="h-8 rounded-lg bg-[#2563EB]/10" />
                  ))}
                </div>
                <Image
                  src={PORTAL_DASHBOARD_DECO_SRC}
                  alt=""
                  width={120}
                  height={120}
                  unoptimized
                  className="absolute bottom-2 right-2 opacity-40"
                />
              </div>
            </MotionGlassCard>
          </motion.div>

          {/* Lignes de connexion + cartes acteurs */}
          {ACTORS.map((actor, i) => {
            const delay = 0.15 + i * 0.1
            const cardProgress = Math.max(0, Math.min((progress - delay) / 0.35, 1))
            const rad = (actor.angle * Math.PI) / 180
            const x = Math.cos(rad) * RADIUS
            const y = Math.sin(rad) * RADIUS
            const Icon = actor.icon

            return (
              <div key={actor.label}>
                <motion.svg
                  className="pointer-events-none absolute left-1/2 top-1/2 z-0 h-full w-full -translate-x-1/2 -translate-y-1/2 overflow-visible"
                  initial={false}
                >
                  <motion.line
                    x1="50%"
                    y1="50%"
                    x2={`calc(50% + ${x}px)`}
                    y2={`calc(50% + ${y}px)`}
                    stroke={actor.color}
                    strokeWidth="2"
                    strokeOpacity={0.4 * linesProgress * cardProgress}
                    strokeDasharray="6 4"
                    animate={{ pathLength: linesProgress * cardProgress }}
                  />
                </motion.svg>

                <motion.div
                  className="absolute left-1/2 top-1/2 z-20"
                  style={{ x: x - 100, y: y - 55 }}
                  initial={false}
                  animate={{
                    opacity: cardProgress,
                    scale: 0.85 + cardProgress * 0.15,
                  }}
                >
                  <MotionGlassCard className="flex w-[200px] flex-col items-center gap-3 p-5">
                    <div
                      className="rounded-xl p-3"
                      style={{ background: `${actor.color}22`, border: `1px solid ${actor.color}44` }}
                    >
                      <Icon className="h-8 w-8" style={{ color: actor.color }} />
                    </div>
                    <span className="text-center text-[18px] font-semibold text-[#102A43]">{actor.label}</span>
                  </MotionGlassCard>
                </motion.div>
              </div>
            )
          })}
        </div>
      </SceneOverlay>
    </>
  )
}
