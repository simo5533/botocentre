"use client"

import { SOCIAL_FORMATS, type SocialFormat } from "@/lib/social-botoschool/dimensions"
import { cn } from "@/lib/utils"
import { useEffect, useState, type ReactNode } from "react"

type SocialPostFrameProps = {
  format: SocialFormat
  children: ReactNode
  className?: string
  /** Mode export : pas de scale, taille réelle */
  exportMode?: boolean
  dataPostId?: number
}

/**
 * Cadre fixe 1080×1350 ou 1080×1080 — mise à l'échelle responsive pour prévisualisation.
 */
export function SocialPostFrame({ format, children, className, exportMode = false, dataPostId }: SocialPostFrameProps) {
  const { width, height } = SOCIAL_FORMATS[format]
  const [scale, setScale] = useState(1)

  useEffect(() => {
    if (exportMode) return
    const update = () => {
      const pad = 32
      const maxW = Math.min(window.innerWidth - pad, 520)
      const maxH = window.innerHeight * 0.72
      const sx = maxW / width
      const sy = maxH / height
      setScale(Math.min(sx, sy, 1))
    }
    update()
    window.addEventListener("resize", update)
    return () => window.removeEventListener("resize", update)
  }, [width, height, exportMode])

  return (
    <div
      className={cn("relative shrink-0 overflow-hidden shadow-2xl ring-1 ring-white/10", className)}
      style={{
        width,
        height,
        transform: exportMode ? undefined : `scale(${scale})`,
        transformOrigin: "top center",
      }}
      data-social-post-frame
      data-format={format}
      data-post-id={dataPostId}
      data-width={width}
      data-height={height}
    >
      {children}
    </div>
  )
}
