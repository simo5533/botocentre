"use client"

import { REEL_HEIGHT, REEL_WIDTH } from "@/lib/reel-botoschool/timeline"
import { useEffect, useState, type ReactNode } from "react"

type ReelVideoStageProps = {
  children: ReactNode
  exportMode?: boolean
}

export function ReelVideoStage({ children, exportMode = false }: ReelVideoStageProps) {
  const [scale, setScale] = useState(1)

  useEffect(() => {
    if (exportMode) return
    const update = () => {
      const pad = 16
      const sx = (window.innerWidth - pad) / REEL_WIDTH
      const sy = (window.innerHeight - pad) / REEL_HEIGHT
      setScale(Math.min(sx, sy, 1))
    }
    update()
    window.addEventListener("resize", update)
    return () => window.removeEventListener("resize", update)
  }, [exportMode])

  return (
    <div
      className="relative overflow-hidden bg-[#020918] shadow-2xl"
      style={{
        width: REEL_WIDTH,
        height: REEL_HEIGHT,
        transform: exportMode ? undefined : `scale(${scale})`,
        transformOrigin: "center center",
      }}
      data-reel-stage
      data-width={REEL_WIDTH}
      data-height={REEL_HEIGHT}
    >
      {children}
    </div>
  )
}
