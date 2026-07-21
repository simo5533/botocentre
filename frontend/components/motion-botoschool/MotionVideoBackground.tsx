"use client"

import { MOTION_ENVELOPE_BG_SRC } from "@/lib/motion-botoschool/theme"
import Image from "next/image"

/** Fond motion — photo enveloppe BotoSchool (identique au site web) */
export function MotionVideoBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#f4f8ff]" aria-hidden>
      <Image
        src={MOTION_ENVELOPE_BG_SRC}
        alt=""
        fill
        priority
        unoptimized
        className="object-cover object-center"
        sizes="1920px"
      />

      {/* Overlay léger — même traitement que .portal-envelope-banner */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(255,255,255,0.82) 0%, rgba(244,248,255,0.76) 50%, rgba(234,244,255,0.72) 100%)",
        }}
      />

      {/* Vignette très douce pour cadrer le contenu */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(11,58,103,0.08)_100%)]" />
    </div>
  )
}
