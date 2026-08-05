"use client"

import { cn } from "@/lib/utils"

/** Plume décorative BotoSchool (sidebar + fond contenu). */
export function AdminFeatherSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 160 360"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("pointer-events-none select-none", className)}
      aria-hidden
    >
      <path
        d="M80 10C98 62 118 92 128 138c10 46 6 92-10 138-8 24-18 44-30 62 10-18 22-40 30-62 16-46 20-92 10-138C118 92 98 62 80 10Z"
        fill="currentColor"
        opacity="0.22"
      />
      <path
        d="M80 36c10 36 24 66 30 100 6 34 2 68-14 100-6 14-14 26-22 36 8-10 16-22 22-36 16-32 20-66 14-100-6-34-20-64-30-100Z"
        fill="currentColor"
        opacity="0.38"
      />
      <path
        d="M78 58c6 22 10 46 10 68 0 22-2 46-10 68-2 8-6 16-8 22 2-6 6-14 8-22 8-22 10-46 10-68 0-22-4-46-10-68Z"
        fill="white"
        opacity="0.45"
      />
    </svg>
  )
}

/** Constellation discrète en bas de sidebar. */
export function AdminConstellationSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 240 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("pointer-events-none select-none", className)}
      aria-hidden
    >
      <circle cx="40" cy="90" r="2" fill="white" opacity="0.35" />
      <circle cx="80" cy="70" r="2.5" fill="white" opacity="0.45" />
      <circle cx="120" cy="95" r="2" fill="white" opacity="0.3" />
      <circle cx="160" cy="60" r="2" fill="white" opacity="0.4" />
      <circle cx="200" cy="85" r="2.5" fill="white" opacity="0.35" />
      <path
        d="M40 90 L80 70 L120 95 L160 60 L200 85"
        stroke="white"
        strokeOpacity="0.12"
        strokeWidth="1"
        strokeDasharray="4 6"
      />
    </svg>
  )
}

const BOKEH_DOTS = [
  { top: "12%", left: "8%", size: 6, opacity: 0.35 },
  { top: "28%", left: "72%", size: 8, opacity: 0.25 },
  { top: "45%", left: "18%", size: 5, opacity: 0.3 },
  { top: "62%", left: "85%", size: 7, opacity: 0.2 },
  { top: "78%", left: "42%", size: 6, opacity: 0.28 },
  { top: "22%", left: "52%", size: 4, opacity: 0.22 },
] as const

/** Filigrane plume + particules lumineuses (maquette dashboard IA). */
export function AdminContentFeatherBg() {
  return (
    <div className="admin-content-feather pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {BOKEH_DOTS.map((dot, i) => (
        <span
          key={i}
          className="admin-bokeh-dot"
          style={{
            top: dot.top,
            left: dot.left,
            width: dot.size,
            height: dot.size,
            opacity: dot.opacity,
            animationDelay: `${i * 0.4}s`,
          }}
        />
      ))}
      <AdminFeatherSvg className="admin-content-feather-svg animate-admin-feather-float text-white/70" />
    </div>
  )
}
