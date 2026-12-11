"use client"

/**
 * Scènes motion premium v5 — brief BotoSchool strict
 * Plume : wipe · aspiration · connexion · validation · draw logo
 * Lettre fond · Boto assistant · rythme 2–4 actions / phrase VO
 */

import { motion } from "framer-motion"
import Image from "next/image"
import type { ReelScene } from "@/lib/reel-botoschool/timeline"
import { REEL_BRAND, REEL_PROBLEM_SCENES } from "@/lib/reel-botoschool/assets"
import { sceneMs, seg } from "@/lib/reel-botoschool/motion"
import { BEAT, activeBenefitIndex, activePlatformIndex, beatSeg } from "@/lib/reel-botoschool/beat-sheet"
import { PORTAL_SIDEBAR_LOGO_SRC } from "@/lib/portal-brand"
import { ReelAssetImage } from "./ReelAssetImage"
import {
  ReelAnimatedTitle,
  ReelBotoAssistant,
  ReelDashboardMock,
  ReelGlass,
  ReelPremiumCard,
  DataFlowLine,
  PlatformHub,
  NotificationPopup,
  MicroGlitch,
  ReelUiMiniMock,
} from "./ReelPremiumUi"
import { ReelLetterCard } from "./ReelPlumeBrand"
import {
  Bell,
  Building2,
  Bus,
  Clock,
  CreditCard,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  LayoutDashboard,
  MessageCircle,
  Phone,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react"

type SceneProps = { scene: ReelScene; progress: number; elapsedMs: number }
const springSnappy = { type: "spring" as const, stiffness: 340, damping: 26 }

/* SCÈNE 1 — HOOK : enveloppe + chaos aspiré par plume IA dès 1.5s */
export function ReelSceneHook({ scene, elapsedMs }: SceneProps) {
  const ms = sceneMs(elapsedMs, scene.startMs)
  const chaos = [
    { label: "WhatsApp", icon: MessageCircle, color: "#25D366", img: REEL_PROBLEM_SCENES.whatsapp, x: 8, y: 58, r: -8, at: 200 },
    { label: "Excel", icon: FileSpreadsheet, color: "#217346", img: REEL_PROBLEM_SCENES.excel, x: 62, y: 55, r: 6, at: 500 },
    { label: "Papiers", icon: FileText, color: "#F59E0B", img: REEL_PROBLEM_SCENES.papier, x: 72, y: 68, r: -4, at: 800 },
    { label: "Appels", icon: Phone, color: "#EF4444", img: REEL_PROBLEM_SCENES.appels, x: 12, y: 72, r: 8, at: 800 },
  ]

  const suck = beatSeg(elapsedMs, BEAT.hook_suck, 3000)

  return (
    <motion.div className="relative h-full w-full">
      <motion.div className="absolute left-1/2 top-[38%] z-10 -translate-x-1/2 -translate-y-1/2" animate={{ opacity: seg(ms, 0, 600), scale: 0.85 + seg(ms, 0, 600) * 0.15 }}>
        <ReelLetterCard glow className="px-6 py-4">
          <Image src={REEL_BRAND.logo} alt="BotoSchool" width={320} height={108} unoptimized className="w-[240px]" onError={(e) => { (e.target as HTMLImageElement).src = PORTAL_SIDEBAR_LOGO_SRC }} />
        </ReelLetterCard>
      </motion.div>

      <div className="absolute inset-x-0 top-[6%] z-30 px-8 text-center">
        <ReelAnimatedTitle text={scene.screenText[0]} progress={seg(ms, 100, 900)} highlightWords={["temps"]} size="lg" />
        <motion.p className="mt-3 font-display text-[28px] font-semibold text-cyan-200/90" animate={{ opacity: seg(ms, 600, 1200) }}>
          La plume BotoSchool centralise tout.
        </motion.p>
      </div>

      {chaos.map((item, i) => {
        const p = seg(ms, item.at, item.at + 350)
        const Icon = item.icon
        const toCenterX = (540 - item.x * 10.8) * suck
        const toCenterY = (680 - item.y * 19.2) * suck

        return (
          <motion.div
            key={item.label}
            className="absolute z-20"
            style={{ left: `${item.x}%`, top: `${item.y}%` }}
            animate={{
              scale: p * (1 - suck * 0.85),
              opacity: p * (1 - suck),
              rotate: (item.r ?? 0) + suck * 180,
              x: (1 - p) * (i % 2 ? 90 : -90) + toCenterX,
              y: (1 - p) * 50 + toCenterY,
            }}
            transition={springSnappy}
          >
            <ReelLetterCard glow className="flex items-center gap-2 px-4 py-3">
              {item.img ? (
                <ReelAssetImage src={item.img} alt="" width={40} height={40} className="h-10 w-10 rounded-lg object-cover" />
              ) : (
                <Icon className="h-7 w-7" style={{ color: item.color }} strokeWidth={2.2} />
              )}
              <span className="text-[20px] font-bold">{item.label}</span>
            </ReelLetterCard>
          </motion.div>
        )
      })}

      <NotificationPopup label="Message non lu × 12" x="18%" y="62%" show={ms > 1400} delay={0.06} />
    </motion.div>
  )
}

/* SCÈNE 2 — 3–8s : 3 problèmes + Boto analyse + plume relie à 7.4s */
export function ReelSceneProblem({ scene, elapsedMs }: SceneProps) {
  const ms = sceneMs(elapsedMs, scene.startMs)
  const cards = [
    { title: "Communication dispersée", subtitle: "Messages, appels et papiers partout.", icon: MessageCircle, color: "#F87171", badge: "×8", at: 0 },
    { title: "Suivi difficile", subtitle: "Absences, retards et notes à contrôler.", icon: TrendingUp, color: "#FB923C", badge: "!", at: 1500 },
    { title: "Organisation lourde", subtitle: "Trop d'Excel, trop de manuel.", icon: FileSpreadsheet, color: "#FBBF24", at: 3000 },
  ]

  return (
    <div className="relative flex h-full flex-col items-center justify-center gap-3 px-6 pt-[12%]">
      <div className="mb-2 text-center">
        <ReelAnimatedTitle text={scene.screenText[0]} progress={seg(ms, 0, 750)} size="md" />
        <motion.p className="mt-2 font-display text-[36px] font-bold text-cyan-300" animate={{ opacity: seg(ms, 500, 1100), y: (1 - seg(ms, 500, 1100)) * 14 }}>
          {scene.screenText[1]}
        </motion.p>
      </div>

      {cards.map((c) => {
        const cardMs = ms - c.at
        const p = seg(cardMs, 0, 850)
        const Icon = c.icon
        const active = seg(cardMs, 400, 1200) > 0.5 && cardMs < 1300
        return (
          <motion.div key={c.title} style={{ width: "86%" }} animate={{ scale: active ? 1.04 : 0.96, opacity: active ? 1 : 0.6 + p * 0.35 }}>
            <ReelLetterCard glow={active} className="flex min-h-[110px] items-center gap-4 px-5 py-4">
              <div className="rounded-xl p-3" style={{ background: `${c.color}22` }}>
                <Icon className="h-8 w-8" style={{ color: c.color }} strokeWidth={2.2} />
              </div>
              <div className="flex-1">
                <p className="text-[28px] font-bold leading-tight">{c.title}</p>
                <p className="mt-1 text-[20px] font-medium text-[#64748B]">{c.subtitle}</p>
              </div>
              {c.badge ? <span className="rounded-full bg-red-500/15 px-2.5 py-1 text-[14px] font-bold text-red-600">{c.badge}</span> : null}
            </ReelLetterCard>
          </motion.div>
        )
      })}

      <ReelBotoAssistant show={elapsedMs >= BEAT.prob_boto} progress={beatSeg(elapsedMs, BEAT.prob_boto, BEAT.prob_plume_connect)} className="right-[6%] top-[12%]" lookDir={-1} react={elapsedMs >= BEAT.prob_card3} />
    </div>
  )
}

/* SCÈNE 3 — 8–13s : plume wipe · aspiration · data lines · dashboard · Boto */
export function ReelSceneSolution({ scene, elapsedMs }: SceneProps) {
  const ms = sceneMs(elapsedMs, scene.startMs)
  const suck = seg(ms, 500, 1900)
  const build = seg(ms, 2100, 4500)
  const glitch = ms > 3900 && ms < 4300

  return (
    <>
      <DataFlowLine progress={seg(ms, 900, 2800)} />
      <MicroGlitch active={glitch} />

      <motion.div className="relative flex h-full flex-col items-center justify-center px-5" animate={{ scale: 0.9 + build * 0.12 }}>
        {["Excel", "WhatsApp", "Papiers", "Appels"].map((l, i) => (
          <motion.div key={l} className="absolute z-10" style={{ left: `${10 + i * 22}%`, top: `${14 + i * 9}%` }} animate={{ x: (540 - (10 + i * 22) * 10.8) * suck, y: (700 - (14 + i * 9) * 19.2) * suck, scale: 1 - suck * 0.92, opacity: 1 - suck, rotate: suck * 220 }}>
            <ReelGlass variant="dark" className="px-4 py-2 text-[15px] font-bold">{l}</ReelGlass>
          </motion.div>
        ))}

        <motion.div className="relative z-20" animate={{ scale: 0.65 + build * 0.4, opacity: build }}>
          <ReelDashboardMock buildProgress={build} />
        </motion.div>

        <motion.div className="absolute bottom-[20%] z-30 text-center" animate={{ opacity: build, y: (1 - build) * 22 }}>
          <ReelAnimatedTitle text={scene.screenText[0]} progress={build} highlightWords={["BotoSchool", "centralise"]} size="md" />
          <motion.p className="mt-2 text-[34px] font-semibold text-white/85" animate={{ opacity: seg(build, 0.35, 1) }}>{scene.screenText[1]}</motion.p>
        </motion.div>

        <ReelBotoAssistant show={elapsedMs >= BEAT.sol_boto} progress={beatSeg(elapsedMs, BEAT.sol_boto, 13000)} react className="left-[8%] top-[36%]" size={54} />
        <motion.div className="pointer-events-none absolute left-1/2 top-[40%] z-5 h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-400/20 blur-[110px]" animate={{ opacity: seg(ms, 1800, 3600) * 0.9, scale: [0.7, 1.2, 1] }} />
      </motion.div>
    </>
  )
}

/* SCÈNE 4 — 13–21s : hub + plume dessine connexions + focus rotation */
export function ReelScenePlatform({ scene, progress, elapsedMs }: SceneProps) {
  const ms = sceneMs(elapsedMs, scene.startMs)
  const activeIdx = activePlatformIndex(elapsedMs)
  const plumeHub = beatSeg(elapsedMs, BEAT.plat_data, BEAT.plat_global)

  const roles: Array<{ label: string; micro: string; icon: typeof Building2; color: string; variant: "admin" | "parent" | "teacher" | "student"; at: number }> = [
    { label: "Administration", micro: "Tableau de bord live", icon: Building2, color: "#1D6FFF", variant: "admin", at: BEAT.plat_admin - scene.startMs },
    { label: "Parents", micro: "Notifications instantanées", icon: Users, color: "#38BDF8", variant: "parent", at: BEAT.plat_parents - scene.startMs },
    { label: "Professeurs", micro: "Suivi des groupes", icon: LayoutDashboard, color: "#60A5FA", variant: "teacher", at: BEAT.plat_prof - scene.startMs },
    { label: "Élèves", micro: "Progression claire", icon: GraduationCap, color: "#7DD3FC", variant: "student", at: BEAT.plat_eleves - scene.startMs },
  ]

  return (
    <div className="relative flex h-full flex-col items-center px-5 pt-[9%]">
      <div className="mb-3 text-center">
        <ReelAnimatedTitle text={scene.screenText[0]} progress={seg(ms, 0, 650)} highlightWords={["connectée"]} size="md" />
      </div>

      <PlatformHub progress={progress} activeIndex={Math.min(activeIdx, 3)} plumeDraw={plumeHub} />

      <motion.div className="relative z-10 mb-2 rounded-2xl border border-cyan-400/50 bg-[#041428]/85 px-7 py-3 backdrop-blur-xl" animate={{ scale: seg(ms, 150, 700), opacity: seg(ms, 150, 550) }} style={{ boxShadow: "0 0 48px rgba(56,189,248,0.35)" }}>
        <span className="font-display text-[24px] font-black text-cyan-300">BotoSchool</span>
      </motion.div>

      <div className="relative z-10 grid w-full max-w-[780px] grid-cols-2 gap-3">
        {roles.map((c, i) => {
          const p = seg(ms, c.at, c.at + 850)
          const Icon = c.icon
          const isActive = activeIdx === i
          return (
            <motion.div key={c.label} animate={{ opacity: 0.35 + p * 0.65, scale: isActive ? 1.05 : 0.92, y: isActive ? -6 : 0 }} transition={springSnappy}>
              <ReelGlass variant="dark" glow={isActive} className="overflow-hidden p-3">
                <div className="flex items-center gap-2">
                  <div className="rounded-lg p-1.5" style={{ background: `${c.color}30` }}><Icon className="h-6 w-6" style={{ color: c.color }} /></div>
                  <span className="text-[20px] font-bold">{c.label}</span>
                </div>
                <div className="mt-2 h-[72px] overflow-hidden rounded-lg border border-cyan-400/15 bg-[#041428]/50 p-1">
                  <ReelUiMiniMock variant={c.variant} progress={seg(ms, c.at, c.at + 700)} />
                </div>
                <motion.p className="mt-2 text-[14px] font-semibold text-cyan-200" animate={{ opacity: p > 0.35 ? 1 : 0 }}>{c.micro}</motion.p>
              </ReelGlass>
            </motion.div>
          )
        })}
      </div>

      <motion.div className="relative z-10 mt-3 w-[86%]" animate={{ opacity: beatSeg(elapsedMs, BEAT.plat_transport, BEAT.plat_data), y: (1 - beatSeg(elapsedMs, BEAT.plat_transport, BEAT.plat_data)) * 18 }}>
        <ReelGlass variant="dark" glow={activeIdx >= 4} className="overflow-hidden p-3">
          <div className="flex items-center gap-3">
            <Bus className="h-7 w-7 text-orange-400" />
            <div className="flex-1"><p className="text-[21px] font-bold">Transport live</p><p className="text-[14px] text-white/70">Suivi clair et notifications</p></div>
          </div>
          <div className="mt-2 h-10 rounded-lg border border-orange-400/20 bg-[#041428]/40 p-1">
            <ReelUiMiniMock variant="transport" progress={beatSeg(elapsedMs, BEAT.plat_transport, BEAT.plat_notif_parent)} />
          </div>
        </ReelGlass>
      </motion.div>

      <ReelBotoAssistant show={elapsedMs >= BEAT.plat_core + 500} progress={progress} className="right-[5%] top-[40%]" size={50} react={elapsedMs >= BEAT.plat_notif_parent} lookDir={1} />
      <NotificationPopup label="Notification parent envoyée" x="50%" y="80%" show={elapsedMs >= BEAT.plat_notif_parent} />
      <DataFlowLine progress={beatSeg(elapsedMs, BEAT.plat_data, BEAT.plat_global)} />
    </div>
  )
}

/* SCÈNE 5 — 21–27s : bénéfices + plume valide — contenu visible dès frame 0 */
export function ReelSceneBenefits({ scene, elapsedMs }: SceneProps) {
  const ms = sceneMs(elapsedMs, scene.startMs)
  const activeIdx = activeBenefitIndex(elapsedMs)
  const benefits = [
    { title: "Gain de temps", subtitle: "Moins de tâches manuelles", icon: Clock, at: BEAT.ben_time - scene.startMs },
    { title: "Communication fluide", subtitle: "Parents et école connectés", icon: MessageCircle, at: BEAT.ben_comm - scene.startMs },
    { title: "Transport live", subtitle: "Suivi clair et notifications", icon: Bus, at: BEAT.ben_transport - scene.startMs },
    { title: "Pilotage intelligent", subtitle: "Décisions basées sur les données", icon: TrendingUp, at: BEAT.ben_pilot - scene.startMs },
    { title: "Suivi scolaire clair", subtitle: "Tout est centralisé", icon: Zap, at: BEAT.ben_suivi - scene.startMs },
  ]

  return (
    <div className="relative flex h-full flex-col items-center justify-center gap-2 px-6 pt-4">
      <DataFlowLine progress={Math.min(1, ms / 350)} />

      <div className="mb-2 text-center">
        <ReelAnimatedTitle text={scene.screenText[0]} progress={seg(ms, 0, 400)} highlightWords={["simple", "rapide", "intelligent"]} size="sm" />
      </div>

      {benefits.map((b, i) => (
        <div key={b.title} className="relative flex w-full justify-center">
          <ReelPremiumCard title={b.title} subtitle={b.subtitle} icon={b.icon} color="#38BDF8" progress={seg(ms, b.at, b.at + 650)} active={activeIdx === i} width="88%" />
        </div>
      ))}
    </div>
  )
}

/* SCÈNE 6 — CTA : logo dans enveloppe */
export function ReelSceneCta({ scene, elapsedMs }: SceneProps) {
  const logoReveal = beatSeg(elapsedMs, BEAT.cta_logo, BEAT.cta_slogan)
  const slogan = beatSeg(elapsedMs, BEAT.cta_slogan, BEAT.cta_site)
  const site = beatSeg(elapsedMs, BEAT.cta_site, BEAT.cta_button)
  const cta = beatSeg(elapsedMs, BEAT.cta_button, 30000)

  return (
    <div className="relative flex h-full flex-col items-center justify-center overflow-hidden px-6">
      <motion.div className="relative z-20" animate={{ scale: 0.75 + logoReveal * 0.25, opacity: logoReveal }}>
        <ReelLetterCard glow className="px-10 py-8">
          <Image src={REEL_BRAND.logo} alt="BotoSchool" width={520} height={175} unoptimized className="w-[380px]" onError={(e) => { (e.target as HTMLImageElement).src = PORTAL_SIDEBAR_LOGO_SRC }} />
        </ReelLetterCard>
      </motion.div>

      <motion.p className="relative z-20 mt-8 max-w-[900px] text-center font-display text-[34px] font-bold leading-snug text-white" animate={{ opacity: slogan, y: (1 - slogan) * 16 }}>{scene.screenText[1]}</motion.p>
      <motion.p className="relative z-20 mt-3 text-[30px] font-bold text-cyan-300" animate={{ opacity: site, scale: 0.92 + site * 0.08 }}>{scene.screenText[3]}</motion.p>

      <motion.div className="relative z-20 mt-8" animate={{ opacity: cta, y: (1 - cta) * 20, scale: 0.9 + cta * 0.1 }}>
        <motion.div className="flex items-center gap-3 rounded-full bg-gradient-to-r from-[#1D6FFF] to-[#38BDF8] px-12 py-5 text-[30px] font-bold text-white shadow-[0_16px_56px_rgba(29,111,255,0.65)]" animate={{ boxShadow: ["0 16px 56px rgba(29,111,255,0.55)", "0 20px 64px rgba(56,189,248,0.8)", "0 16px 56px rgba(29,111,255,0.55)"] }} transition={{ duration: 1.6, repeat: Number.POSITIVE_INFINITY }}>
          {scene.screenText[2]}
        </motion.div>
      </motion.div>

      <ReelBotoAssistant show={cta > 0.25} progress={cta} className="right-[8%] bottom-[22%]" size={50} react />
    </div>
  )
}
