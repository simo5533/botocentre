"use client"

/**
 * POST 3 — Fonctions intelligentes
 * Effet IA premium, glow cyan, cartes modulaires
 */

import type { SocialPostData } from "@/lib/social-botoschool/posts"
import type { SocialFormat } from "@/lib/social-botoschool/dimensions"
import { SocialGlass, SocialPostBg, SocialPostCta, SocialPostHeader } from "../SocialPostUi"
import {
  Brain,
  Bus,
  CalendarClock,
  Compass,
  Database,
  FileSpreadsheet,
  Sparkles,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"

const FEAT_ICONS: LucideIcon[] = [Database, Brain, CalendarClock, FileSpreadsheet, Compass, Bus]

type Props = { post: SocialPostData; format: SocialFormat }

export function SocialPostVisualIntelligent({ post, format }: Props) {
  const compact = format === "square"
  const items = post.items ?? []

  return (
    <SocialPostBg variant="gradient-ia">
      {/* Glow IA central */}
      <div className="pointer-events-none absolute left-1/2 top-[45%] h-[400px] w-[400px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#1D6FFF]/15 blur-[80px]" />

      <SocialPostHeader headline={post.headline} subheadline={post.subheadline} dark compact={compact} />

      <div
        className={
          compact
            ? "relative z-10 mx-auto mt-4 grid max-w-[920px] grid-cols-2 gap-3 px-10"
            : "relative z-10 mx-auto mt-6 grid max-w-[960px] grid-cols-2 gap-4 px-10"
        }
      >
        {items.map((label, i) => {
          const Icon = FEAT_ICONS[i % FEAT_ICONS.length]
          const highlight = i === 0
          return (
            <SocialGlass
              key={label}
              dark
              glow={highlight}
              className={`relative flex items-center gap-3 px-4 ${compact ? "py-3" : "py-4"} ${highlight ? "border-[#1D6FFF]/40 bg-[#1D6FFF]/15" : ""}`}
            >
              {highlight ? (
                <Sparkles className="absolute -right-1 -top-1 h-5 w-5 text-cyan-300" />
              ) : null}
              <div className="rounded-lg bg-white/10 p-2 shrink-0">
                <Icon className="h-6 w-6 text-cyan-300" strokeWidth={1.5} />
              </div>
              <span className="text-[15px] font-semibold leading-tight text-white">{label}</span>
            </SocialGlass>
          )
        })}
      </div>

      <footer className="absolute bottom-16 left-0 right-0 z-20 px-12 text-center">
        <SocialPostCta label={post.cta} dark />
      </footer>
    </SocialPostBg>
  )
}
