"use client"

import { AnimatePresence, motion } from "framer-motion"
import type { ReelSceneKey } from "@/lib/reel-botoschool/timeline"
import type { ReelScene } from "@/lib/reel-botoschool/timeline"
import { ReelBackground, ReelGlass } from "./ReelUi"
import { PORTAL_HEADER_LOGO_SRC, PORTAL_DASHBOARD_DECO_SRC, PORTAL_SIDEBAR_LOGO_SRC } from "@/lib/portal-brand"
import Image from "next/image"
import {
  Building2,
  Clock,
  FileSpreadsheet,
  GraduationCap,
  LayoutDashboard,
  MessageSquare,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react"

type Props = { sceneKey: ReelSceneKey; scene: ReelScene; progress: number }

const fade = {
  initial: { opacity: 0, filter: "blur(6px)" },
  animate: { opacity: 1, filter: "blur(0px)" },
  exit: { opacity: 0, filter: "blur(6px)" },
  transition: { duration: 0.4 },
}

function SceneHook({ scene, progress }: Props) {
  const chaos = Math.min(progress / 0.6, 1)
  const freeze = Math.max(0, (progress - 0.65) / 0.35)
  const items = ["Excel", "WhatsApp", "Appels", "Bulletins", "Absences", "Notes"]

  return (
    <div className="relative flex h-full flex-col items-center px-10 pt-32">
      <div className="relative h-[720px] w-full">
        {items.map((label, i) => (
          <motion.div
            key={label}
            className="absolute"
            style={{
              left: `${15 + (i % 3) * 28}%`,
              top: `${20 + Math.floor(i / 3) * 22}%`,
            }}
            animate={{
              opacity: chaos * (1 - freeze * 0.3),
              scale: 0.9 + chaos * 0.1,
              rotate: (i % 2 === 0 ? -1 : 1) * chaos * 8,
            }}
          >
            <ReelGlass className="px-5 py-3">
              <span className="text-[22px] font-semibold text-white">{label}</span>
            </ReelGlass>
          </motion.div>
        ))}
      </div>
      <motion.h1
        className="mt-8 text-center text-[56px] font-bold leading-tight text-white"
        animate={{ opacity: 0.3 + freeze * 0.7, scale: 0.95 + freeze * 0.05 }}
      >
        {scene.screenText.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </motion.h1>
    </div>
  )
}

function SceneProblem({ scene, progress }: Props) {
  const labels = scene.screenText
  const icons = [MessageSquare, FileSpreadsheet, Clock]

  return (
    <div className="flex h-full flex-col items-center px-10 pt-36">
      <div className="flex flex-col gap-5">
        {labels.map((label, i) => {
          const p = Math.max(0, Math.min((progress - i * 0.15) / 0.35, 1))
          const Icon = icons[i] ?? MessageSquare
          return (
            <motion.div
              key={label}
              animate={{ opacity: p, x: (1 - p) * 40 }}
              className="flex items-center gap-4"
            >
              <ReelGlass className="flex items-center gap-4 px-6 py-4">
                <Icon className="h-8 w-8 text-red-300" />
                <span className="text-[32px] font-bold text-white">{label}</span>
              </ReelGlass>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

function SceneSolution({ scene, progress }: Props) {
  const logoP = Math.min(progress / 0.4, 1)
  const dashP = Math.max(0, Math.min((progress - 0.3) / 0.5, 1))

  return (
    <div className="flex h-full flex-col items-center px-10 pt-28">
      <motion.div animate={{ opacity: logoP, scale: 0.9 + logoP * 0.1 }}>
        <Image src={PORTAL_HEADER_LOGO_SRC} alt="BotoSchool" width={480} height={162} unoptimized className="w-[400px]" />
      </motion.div>
      <motion.div
        className="mt-8 text-center"
        animate={{ opacity: logoP }}
      >
        {scene.screenText.map((line) => (
          <p key={line} className="text-[40px] font-bold text-white">
            {line}
          </p>
        ))}
      </motion.div>
      <motion.div
        className="mt-10 w-full max-w-[520px]"
        animate={{ opacity: dashP, y: (1 - dashP) * 30 }}
      >
        <ReelGlass className="relative overflow-hidden p-4">
          <div className="mb-3 flex items-center gap-2 text-cyan-200">
            <LayoutDashboard className="h-5 w-5" />
            <span className="font-semibold">Dashboard BotoSchool</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-10 rounded-lg bg-white/15" />
            ))}
          </div>
          <Image src={PORTAL_DASHBOARD_DECO_SRC} alt="" width={80} height={80} unoptimized className="absolute bottom-2 right-2 opacity-30" />
        </ReelGlass>
      </motion.div>
    </div>
  )
}

function SceneSpaces({ scene, progress }: Props) {
  const actors = [
    { icon: Building2, label: "Administration", color: "#1D6FFF" },
    { icon: Users, label: "Parents", color: "#38BDF8" },
    { icon: GraduationCap, label: "Élèves", color: "#7DD3FC" },
    { icon: LayoutDashboard, label: "Professeurs", color: "#60A5FA" },
  ]

  return (
    <div className="flex h-full flex-col items-center px-10 pt-32">
      <div className="grid w-full max-w-[680px] grid-cols-2 gap-5">
        {actors.map((a, i) => {
          const p = Math.max(0, Math.min((progress - i * 0.12) / 0.35, 1))
          const Icon = a.icon
          return (
            <motion.div
              key={a.label}
              animate={{ opacity: p, scale: 0.85 + p * 0.15, y: (1 - p) * 24 }}
            >
              <ReelGlass className="flex flex-col items-center gap-3 px-4 py-8">
                <div className="rounded-xl p-3" style={{ background: `${a.color}22` }}>
                  <Icon className="h-10 w-10" style={{ color: a.color }} />
                </div>
                <span className="text-[26px] font-bold text-white">{a.label}</span>
              </ReelGlass>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

function SceneBenefits({ scene, progress }: Props) {
  const icons = [Clock, MessageSquare, TrendingUp]

  return (
    <div className="flex h-full flex-col items-center px-10 pt-36">
      {scene.screenText.map((label, i) => {
        const p = Math.max(0, Math.min((progress - i * 0.12) / 0.35, 1))
        const Icon = icons[i] ?? Zap
        return (
          <motion.div key={label} className="mb-5 w-full max-w-[600px]" animate={{ opacity: p, x: (1 - p) * -30 }}>
            <ReelGlass glow className="flex items-center gap-4 px-6 py-5">
              <Icon className="h-9 w-9 text-cyan-300" />
              <span className="text-[34px] font-bold text-white">{label}</span>
            </ReelGlass>
          </motion.div>
        )
      })}
      <motion.div
        className="mt-6 flex gap-3"
        animate={{ opacity: Math.max(0, (progress - 0.5) / 0.5) }}
      >
        {[92, 87, 95].map((n) => (
          <ReelGlass key={n} className="px-4 py-2 text-[28px] font-bold text-cyan-200">
            {n}%
          </ReelGlass>
        ))}
      </motion.div>
    </div>
  )
}

function SceneDifferentiation({ scene, progress }: Props) {
  const p = Math.min(progress / 0.5, 1)

  return (
    <div className="flex h-full flex-col items-center justify-center px-10">
      <motion.div
        animate={{ opacity: p, scale: 0.92 + p * 0.08 }}
        className="relative"
      >
        <ReelGlass glow className="flex h-[280px] w-[280px] items-center justify-center rounded-full">
          <svg viewBox="0 0 200 200" className="h-[200px] w-[200px]" aria-hidden>
            <path
              d="M 100 40 Q 130 80 120 120 Q 110 160 90 170 Q 70 150 75 110 Q 80 70 100 40 Z"
              fill="#1D6FFF"
              opacity="0.6"
            />
            <circle cx="100" cy="100" r="8" fill="#38BDF8" />
          </svg>
        </ReelGlass>
      </motion.div>
      <motion.div className="mt-12 text-center" animate={{ opacity: p }}>
        {scene.screenText.map((line) => (
          <p key={line} className="text-[44px] font-bold text-white">
            {line}
          </p>
        ))}
      </motion.div>
    </div>
  )
}

function SceneCta({ scene, progress }: Props) {
  const logoP = Math.min(progress / 0.35, 1)
  const ctaP = Math.max(0, Math.min((progress - 0.25) / 0.45, 1))

  return (
    <div className="flex h-full flex-col items-center px-10 pt-28">
      <motion.div animate={{ opacity: logoP, scale: 0.92 + logoP * 0.08 }}>
        <div className="rounded-2xl bg-white px-10 py-6 shadow-xl">
          <Image src={PORTAL_SIDEBAR_LOGO_SRC} alt="BotoSchool" width={420} height={142} unoptimized className="w-[340px]" />
        </div>
      </motion.div>
      <motion.div
        className="mt-10"
        animate={{ opacity: ctaP, y: (1 - ctaP) * 20 }}
      >
        <div className="rounded-full bg-gradient-to-r from-[#1D6FFF] to-[#2563EB] px-12 py-5 text-[30px] font-bold text-white shadow-lg">
          Demander une démonstration
        </div>
      </motion.div>
      <motion.p
        className="mt-8 text-[40px] font-bold text-cyan-200"
        animate={{ opacity: ctaP }}
      >
        botoschool.ma
      </motion.p>
    </div>
  )
}

export function ReelSceneRenderer({ sceneKey, scene, progress }: Props) {
  return (
    <AnimatePresence mode="wait">
      <motion.div key={sceneKey} className="absolute inset-0" {...fade}>
        <ReelBackground />
        {sceneKey === "hook" && <SceneHook sceneKey={sceneKey} scene={scene} progress={progress} />}
        {sceneKey === "problem" && <SceneProblem sceneKey={sceneKey} scene={scene} progress={progress} />}
        {sceneKey === "solution" && <SceneSolution sceneKey={sceneKey} scene={scene} progress={progress} />}
        {sceneKey === "platform" && <SceneSpaces sceneKey={sceneKey} scene={scene} progress={progress} />}
        {sceneKey === "benefits" && <SceneBenefits sceneKey={sceneKey} scene={scene} progress={progress} />}
        {sceneKey === "cta" && <SceneCta sceneKey={sceneKey} scene={scene} progress={progress} />}
      </motion.div>
    </AnimatePresence>
  )
}
