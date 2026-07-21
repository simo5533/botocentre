"use client"

/**
 * SCÈNE 6 — 42s à 50s
 * Transport scolaire live + notification parent
 * Voix-off : « Avec le suivi du transport scolaire en direct… »
 */

import { MotionGlassCard } from "../MotionGlassCard"
import { SceneHeadline, SceneOverlay } from "../SceneHeadline"
import { motion } from "framer-motion"
import { Bell, MapPin, Shield } from "lucide-react"

type Scene06TransportProps = {
  progress: number
}

/** Positions approximatives le long de la route (pourcentages) */
function busPosition(t: number) {
  const x = 8 + t * 84
  const y = 70 - Math.sin(t * Math.PI) * 28
  return { left: `${x}%`, top: `${y}%` }
}

export function Scene06Transport({ progress }: Scene06TransportProps) {
  const busProgress = Math.min(progress / 0.5, 1)
  const notifProgress = Math.max(0, Math.min((progress - 0.45) / 0.35, 1))
  const busPos = busPosition(busProgress)

  return (
    <>
      <SceneHeadline
        title="Transport scolaire en live"
        subtitle="Tracking, notifications et sécurité parents"
      />
      <SceneOverlay className="pt-32">
        <div className="relative flex items-center justify-center">
          <MotionGlassCard className="relative h-[380px] w-[780px] overflow-hidden p-6">
            <svg viewBox="0 0 780 340" className="absolute inset-0 h-full w-full" aria-hidden>
              <defs>
                <linearGradient id="routeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#1D6FFF" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.85" />
                </linearGradient>
              </defs>
              <path
                d="M 40 240 Q 180 80 390 170 T 740 130"
                fill="none"
                stroke="url(#routeGrad)"
                strokeWidth="4"
                strokeDasharray="12 8"
                opacity="0.55"
              />
              <motion.path
                d="M 40 240 Q 180 80 390 170 T 740 130"
                fill="none"
                stroke="#60A5FA"
                strokeWidth="3"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: busProgress }}
              />
              {[
                { x: 40, y: 240, label: "École" },
                { x: 390, y: 170, label: "Arrêt" },
                { x: 740, y: 130, label: "Quartier" },
              ].map((pt) => (
                <g key={pt.label}>
                  <circle cx={pt.x} cy={pt.y} r="10" fill="#1D6FFF" opacity="0.35" />
                  <circle cx={pt.x} cy={pt.y} r="5" fill="#7DD3FC" />
                </g>
              ))}
            </svg>

            {/* Bus SVG placeholder premium */}
            <motion.div
              className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
              style={{ left: busPos.left, top: busPos.top }}
              animate={{ scale: [1, 1.04, 1] }}
              transition={{ duration: 1.2, repeat: Number.POSITIVE_INFINITY }}
            >
              <svg width="64" height="40" viewBox="0 0 64 40" aria-hidden>
                <rect x="2" y="6" width="56" height="28" rx="6" fill="#F5B63B" />
                <rect x="8" y="12" width="44" height="14" rx="3" fill="#082B50" opacity="0.75" />
                <circle cx="16" cy="34" r="5" fill="#0F172A" />
                <circle cx="48" cy="34" r="5" fill="#0F172A" />
                <rect x="52" y="10" width="6" height="10" rx="2" fill="#EF4444" />
              </svg>
            </motion.div>

            {/* Pulse GPS sur le bus */}
            <motion.div
              className="absolute z-0 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#1D6FFF]"
              style={{ left: busPos.left, top: busPos.top }}
              animate={{ scale: [1, 2.2], opacity: [0.5, 0] }}
              transition={{ duration: 1.5, repeat: Number.POSITIVE_INFINITY }}
            />

            <div className="absolute bottom-4 left-6 flex gap-8 text-sm text-slate-400">
              <span>École</span>
              <span>Arrêt</span>
              <span>Quartier</span>
            </div>
          </MotionGlassCard>

          {/* Notification parent */}
          <motion.div
            className="absolute -right-4 top-8 z-30"
            initial={false}
            animate={{
              opacity: notifProgress,
              x: (1 - notifProgress) * 60,
              scale: 0.9 + notifProgress * 0.1,
            }}
          >
            <MotionGlassCard glow className="flex w-[340px] items-start gap-4 p-5">
              <div className="rounded-full bg-[#1D6FFF]/30 p-3">
                <Bell className="h-6 w-6 text-[#2563EB]" />
              </div>
              <div>
                <p className="text-sm font-medium text-[#0B3A67]/70">Notification parent</p>
                <p className="mt-1 text-[22px] font-bold text-[#102A43]">Le bus est à proximité</p>
                <div className="mt-3 flex items-center gap-4 text-sm text-[#0B3A67]/70">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-4 w-4" /> GPS live
                  </span>
                  <span className="flex items-center gap-1">
                    <Shield className="h-4 w-4" /> Sécurisé
                  </span>
                </div>
              </div>
            </MotionGlassCard>
          </motion.div>
        </div>
      </SceneOverlay>
    </>
  )
}
