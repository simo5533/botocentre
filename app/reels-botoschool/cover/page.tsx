"use client"

import { PORTAL_SIDEBAR_LOGO_SRC, PORTAL_DASHBOARD_DECO_SRC } from "@/lib/portal-brand"
import { PORTAL_PLUME_CARD_HERO_SRC } from "@/lib/portal-feather"
import Image from "next/image"
import { LayoutDashboard, Sparkles } from "lucide-react"

/** Cover 1080×1920 — miniature Reel Premium v2 */
export default function ReelCoverPage() {
  return (
    <div
      className="relative flex h-[1920px] w-[1080px] flex-col items-center overflow-hidden"
      style={{
        background:
          "radial-gradient(ellipse 100% 50% at 50% 20%, rgba(29,111,255,0.35) 0%, transparent 55%), " +
          "linear-gradient(175deg, #010812 0%, #041428 30%, #082B50 60%, #0B3A67 100%)",
      }}
      data-reel-cover
    >
      <Image
        src={PORTAL_PLUME_CARD_HERO_SRC}
        alt=""
        width={280}
        height={280}
        unoptimized
        className="pointer-events-none absolute right-[-40px] top-[12%] opacity-25"
      />
      <div className="mt-28 rounded-3xl bg-white px-12 py-8 shadow-[0_20px_60px_rgba(29,111,255,0.4)]">
        <Image src={PORTAL_SIDEBAR_LOGO_SRC} alt="BotoSchool" width={520} height={176} unoptimized className="w-[440px]" />
      </div>

      <h1 className="mt-14 max-w-[920px] px-10 text-center text-[58px] font-black leading-tight text-white">
        Le portail intelligent des{" "}
        <span className="text-cyan-300">écoles privées</span> au Maroc
      </h1>

      <div className="relative mt-14 w-[700px] rounded-2xl border border-white/30 bg-white/95 p-6 shadow-[0_12px_40px_rgba(29,111,255,0.3)] backdrop-blur-xl">
        <div className="mb-4 flex items-center gap-2 text-[#2563EB]">
          <LayoutDashboard className="h-6 w-6" />
          <span className="text-xl font-bold">Dashboard BotoSchool</span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div key={n} className="h-11 rounded-lg bg-gradient-to-br from-[#2563EB]/25 to-cyan-400/25" />
          ))}
        </div>
        <Image
          src={PORTAL_DASHBOARD_DECO_SRC}
          alt=""
          width={90}
          height={90}
          unoptimized
          className="absolute bottom-3 right-3 opacity-50"
        />
      </div>

      <div className="mt-12 flex items-center gap-3 rounded-full bg-gradient-to-r from-[#1D6FFF] to-[#38BDF8] px-10 py-4 text-[28px] font-bold text-white shadow-[0_8px_32px_rgba(29,111,255,0.5)]">
        <Sparkles className="h-7 w-7" />
        Demandez une démonstration
      </div>

      <p className="absolute bottom-16 text-[30px] font-semibold text-white/70">botoschool.ma</p>
    </div>
  )
}
