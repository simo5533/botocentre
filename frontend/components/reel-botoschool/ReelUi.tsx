"use client"

import { motion } from "framer-motion"

export function ReelBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden>
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 90% 50% at 50% 20%, rgba(29,111,255,0.22) 0%, transparent 55%), " +
            "linear-gradient(180deg, #020918 0%, #082B50 45%, #0B3A67 75%, #041428 100%)",
        }}
      />
      <motion.div
        animate={{ opacity: [0.2, 0.35, 0.2] }}
        transition={{ duration: 6, repeat: Number.POSITIVE_INFINITY }}
        className="absolute left-1/2 top-[30%] h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#1D6FFF]/12 blur-[90px]"
      />
    </div>
  )
}

export function ReelGlass({
  children,
  className = "",
  glow = false,
}: {
  children: React.ReactNode
  className?: string
  glow?: boolean
}) {
  return (
    <div
      className={`rounded-2xl border border-white/20 bg-white/10 backdrop-blur-xl shadow-lg ${glow ? "ring-1 ring-[#1D6FFF]/40 shadow-[0_0_32px_rgba(29,111,255,0.25)]" : ""} ${className}`}
    >
      {children}
    </div>
  )
}
