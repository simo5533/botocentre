"use client"

/**
 * POST 1 — Problème
 * Fond bleu nuit, cartes désorganisées flottantes
 */

import type { SocialPostData } from "@/lib/social-botoschool/posts"
import type { SocialFormat } from "@/lib/social-botoschool/dimensions"
import { SocialGlass, SocialPostBg, SocialPostCta, SocialPostHeader } from "../SocialPostUi"
import {
  AlertTriangle,
  Bus,
  ClipboardList,
  CreditCard,
  FileText,
  Users,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"

const ICONS: LucideIcon[] = [ClipboardList, FileText, Users, Bus, FileText, CreditCard]

const OFFSETS = [
  { x: 8, y: 38, r: -6 },
  { x: 52, y: 32, r: 8 },
  { x: 68, y: 48, r: -4 },
  { x: 22, y: 55, r: 5 },
  { x: 78, y: 58, r: -7 },
  { x: 42, y: 62, r: 4 },
]

type Props = { post: SocialPostData; format: SocialFormat }

export function SocialPostVisualProblem({ post, format }: Props) {
  const compact = format === "square"
  const items = post.items ?? []

  return (
    <SocialPostBg variant="night">
      <SocialPostHeader headline={post.headline} subheadline={post.subheadline} dark compact={compact} />

      <div className={compact ? "relative mt-6 h-[420px]" : "relative mt-8 h-[620px]"}>
        {items.map((label, i) => {
          const Icon = ICONS[i % ICONS.length]
          const off = OFFSETS[i % OFFSETS.length]
          return (
            <div
              key={label}
              className="absolute"
              style={{
                left: `${off.x}%`,
                top: `${off.y}%`,
                transform: `translate(-50%, -50%) rotate(${off.r}deg)`,
              }}
            >
              <SocialGlass dark className="flex w-[200px] flex-col items-center gap-2 px-4 py-4">
              <div className="rounded-lg bg-red-500/20 p-2">
                <Icon className="h-6 w-6 text-red-300" strokeWidth={1.5} />
              </div>
              <span className="text-center text-[16px] font-semibold text-white/95">{label}</span>
              </SocialGlass>
            </div>
          )
        })}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <SocialGlass dark glow className="flex items-center gap-3 px-5 py-3">
            <AlertTriangle className="h-8 w-8 text-amber-400" />
            <span className="text-[18px] font-bold text-white/90">Outils dispersés</span>
          </SocialGlass>
        </div>
      </div>

      <footer className="absolute bottom-16 left-0 right-0 z-20 px-12 text-center">
        <SocialPostCta label={post.cta} dark />
      </footer>
    </SocialPostBg>
  )
}
