"use client"

/**
 * POST 4 — Démonstration
 * Logo, dashboard, bénéfices, CTA commercial
 */

import type { SocialPostData } from "@/lib/social-botoschool/posts"
import type { SocialFormat } from "@/lib/social-botoschool/dimensions"
import { PORTAL_SIDEBAR_LOGO_SRC, PORTAL_DASHBOARD_DECO_SRC } from "@/lib/portal-brand"
import { SocialGlass, SocialPostBg, SocialPostCta, SocialPostHeader } from "../SocialPostUi"
import Image from "next/image"
import { CheckCircle2 } from "lucide-react"

type Props = { post: SocialPostData; format: SocialFormat }

export function SocialPostVisualDemo({ post, format }: Props) {
  const compact = format === "square"
  const benefits = post.benefits ?? []

  return (
    <SocialPostBg variant="envelope">
      {/* Dashboard décor arrière-plan */}
      <div className="pointer-events-none absolute right-[-40px] top-[28%] opacity-[0.12]">
        <Image src={PORTAL_DASHBOARD_DECO_SRC} alt="" width={320} height={320} unoptimized />
      </div>

      <div className={compact ? "relative z-20 px-10 pt-8" : "relative z-20 px-12 pt-10"}>
        <div className="mx-auto w-fit rounded-2xl border border-white/60 bg-white px-8 py-5 shadow-lg">
          <Image
            src={PORTAL_SIDEBAR_LOGO_SRC}
            alt="BotoSchool"
            width={420}
            height={142}
            unoptimized
            className="h-auto w-[320px] object-contain"
          />
        </div>
      </div>

      <SocialPostHeader headline={post.headline} subheadline={post.subheadline} compact={compact} />

      <div className={`relative z-10 mx-auto flex flex-wrap justify-center gap-3 px-10 ${compact ? "mt-2" : "mt-4"}`}>
        {benefits.map((b) => (
          <SocialGlass key={b} className="flex items-center gap-2 px-4 py-2.5">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#2563EB]" />
            <span className="text-[16px] font-semibold text-[#102A43]">{b}</span>
          </SocialGlass>
        ))}
      </div>

      <footer className={`absolute left-0 right-0 z-20 flex flex-col items-center gap-4 px-12 text-center ${compact ? "bottom-14" : "bottom-16"}`}>
        <SocialPostCta label="Demander une démonstration" primary />
        <SocialPostCta label={post.cta} />
      </footer>
    </SocialPostBg>
  )
}
