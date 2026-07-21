"use client"

import { STAGE_HEIGHT, STAGE_WIDTH } from "@/lib/motion-botoschool/timeline"
import { useEffect, useState, type ReactNode } from "react"

type MotionVideoStageProps = {
  children: ReactNode
}

/**
 * Scène fixe 1920×1080 — mise à l'échelle responsive pour l'enregistrement OBS.
 */
export function MotionVideoStage({ children }: MotionVideoStageProps) {
  const [scale, setScale] = useState(1)

  useEffect(() => {
    const updateScale = () => {
      const padding = 24
      const sx = (window.innerWidth - padding) / STAGE_WIDTH
      const sy = (window.innerHeight - padding) / STAGE_HEIGHT
      setScale(Math.min(sx, sy, 1))
    }
    updateScale()
    window.addEventListener("resize", updateScale)
    return () => window.removeEventListener("resize", updateScale)
  }, [])

  return (
    <div
      className="relative overflow-hidden rounded-lg shadow-2xl ring-1 ring-white/10"
      style={{
        width: STAGE_WIDTH,
        height: STAGE_HEIGHT,
        transform: `scale(${scale})`,
        transformOrigin: "center center",
      }}
      data-motion-stage
      data-width={STAGE_WIDTH}
      data-height={STAGE_HEIGHT}
    >
      {children}
    </div>
  )
}
