"use client"

/**
 * POST 2 — Solution
 * Dashboard central + 4 acteurs connectés
 */

import type { SocialPostData } from "@/lib/social-botoschool/posts"
import type { SocialFormat } from "@/lib/social-botoschool/dimensions"
import { PORTAL_DASHBOARD_DECO_SRC } from "@/lib/portal-brand"
import { SocialGlass, SocialPostBg, SocialPostCta, SocialPostHeader } from "../SocialPostUi"
import Image from "next/image"
import { Building2, GraduationCap, LayoutDashboard, Users } from "lucide-react"

const ACTORS = [
  { icon: Building2, label: "Administration", color: "#1D6FFF", angle: -90 },
  { icon: GraduationCap, label: "Professeurs", color: "#60A5FA", angle: 0 },
  { icon: Users, label: "Parents", color: "#38BDF8", angle: 90 },
  { icon: LayoutDashboard, label: "Élèves", color: "#7DD3FC", angle: 180 },
]

type Props = { post: SocialPostData; format: SocialFormat }

export function SocialPostVisualSolution({ post, format }: Props) {
  const compact = format === "square"
  const radius = compact ? 200 : 260
  const centerY = compact ? "48%" : "52%"

  return (
    <SocialPostBg variant="gradient-ia">
      <SocialPostHeader headline={post.headline} subheadline={post.subheadline} dark compact={compact} />

      <div className="relative mx-auto mt-4" style={{ height: compact ? 480 : 680 }}>
        {/* Hub dashboard */}
        <div
          className="absolute left-1/2 z-10 -translate-x-1/2 -translate-y-1/2"
          style={{ top: centerY }}
        >
          <SocialGlass dark glow className="w-[340px] overflow-hidden">
            <div className="flex items-center gap-2 border-b border-white/10 px-5 py-3">
              <LayoutDashboard className="h-5 w-5 text-cyan-300" />
              <span className="text-[17px] font-semibold text-white">Dashboard BotoSchool</span>
            </div>
            <div className="relative p-4">
              <div className="grid grid-cols-3 gap-2">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="h-6 rounded-md bg-white/10" />
                ))}
              </div>
              <Image
                src={PORTAL_DASHBOARD_DECO_SRC}
                alt=""
                width={80}
                height={80}
                unoptimized
                className="absolute bottom-1 right-1 opacity-35"
              />
            </div>
          </SocialGlass>
        </div>

        {/* Acteurs + lignes */}
        {ACTORS.map((actor) => {
          const rad = (actor.angle * Math.PI) / 180
          const x = 50 + (Math.cos(rad) * radius) / 10.8
          const y = parseFloat(centerY) + (Math.sin(rad) * radius) / (compact ? 13.5 : 10.8)
          const Icon = actor.icon
          return (
            <div key={actor.label}>
              <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
                <line
                  x1="50%"
                  y1={centerY}
                  x2={`${x}%`}
                  y2={`${y}%`}
                  stroke={actor.color}
                  strokeWidth="2"
                  strokeOpacity="0.45"
                  strokeDasharray="6 4"
                />
              </svg>
              <div
                key={actor.label}
                className="absolute"
                style={{
                  left: `${x}%`,
                  top: `${y}%`,
                  transform: "translate(-50%, -50%)",
                }}
              >
                <SocialGlass dark className="flex w-[168px] flex-col items-center gap-2 px-3 py-4">
                  <div className="rounded-lg p-2" style={{ background: `${actor.color}22` }}>
                    <Icon className="h-6 w-6" style={{ color: actor.color }} />
                  </div>
                  <span className="text-center text-[14px] font-semibold text-white">{actor.label}</span>
                </SocialGlass>
              </div>
            </div>
          )
        })}
      </div>

      <footer className="absolute bottom-16 left-0 right-0 z-20 px-12 text-center">
        <SocialPostCta label={post.cta} dark />
      </footer>
    </SocialPostBg>
  )
}
