"use client"

import { useEffect, useRef, useState } from "react"
import { useReducedMotion } from "framer-motion"
import { cn } from "@/lib/utils"

type AnimatedCounterProps = {
  value: number
  durationMs?: number
  className?: string
  suffix?: string
  decimals?: number
}

/**
 * Compteur KPI — une seule fois au montage, max ~800 ms.
 * Désactivé avec prefers-reduced-motion.
 */
export function AnimatedCounter({
  value,
  durationMs = 700,
  className,
  suffix = "",
  decimals = 0,
}: AnimatedCounterProps) {
  const reduceMotion = useReducedMotion()
  const [display, setDisplay] = useState(() => (reduceMotion ? value : 0))
  const started = useRef(false)

  useEffect(() => {
    if (reduceMotion) {
      setDisplay(value)
      return
    }

    // Première apparition : compteur. Changements suivants : valeur directe.
    if (started.current) {
      setDisplay(value)
      return
    }

    started.current = true
    const start = performance.now()
    const from = 0
    const target = value
    let frame = 0

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs)
      const eased = 1 - Math.pow(1 - t, 3)
      setDisplay(from + (target - from) * eased)
      if (t < 1) frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, durationMs, reduceMotion])

  const formatted =
    decimals > 0 ? display.toFixed(decimals) : Math.round(display).toLocaleString("fr-FR")

  return (
    <span className={cn("tabular-nums", className)} aria-label={`${Math.round(value)}${suffix}`}>
      {formatted}
      {suffix}
    </span>
  )
}
