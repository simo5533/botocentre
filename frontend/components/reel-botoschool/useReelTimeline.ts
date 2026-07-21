"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import {
  REEL_DURATION_MS,
  getActiveReelScene,
  getReelSceneProgress,
  type ReelScene,
} from "@/lib/reel-botoschool/timeline"
import { getActiveSubtitle, type SubtitleCue } from "@/lib/reel-botoschool/voiceover"

export type ReelTimelineState = {
  elapsedMs: number
  activeScene: ReelScene
  sceneProgress: number
  subtitle: SubtitleCue | null
  isComplete: boolean
}

export function useReelTimeline(runKey: number) {
  const [state, setState] = useState<ReelTimelineState>(() => ({
    elapsedMs: 0,
    activeScene: getActiveReelScene(0),
    sceneProgress: 0,
    subtitle: getActiveSubtitle(0),
    isComplete: false,
  }))
  const startRef = useRef<number | null>(null)
  const rafRef = useRef<number | null>(null)

  const tick = useCallback((timestamp: number) => {
    if (startRef.current === null) startRef.current = timestamp
    const elapsed = timestamp - startRef.current
    const clamped = Math.min(elapsed, REEL_DURATION_MS)
    const activeScene = getActiveReelScene(clamped)

    setState({
      elapsedMs: clamped,
      activeScene,
      sceneProgress: getReelSceneProgress(clamped, activeScene),
      subtitle: getActiveSubtitle(clamped),
      isComplete: clamped >= REEL_DURATION_MS,
    })

    if (clamped < REEL_DURATION_MS) {
      rafRef.current = requestAnimationFrame(tick)
    }
  }, [])

  useEffect(() => {
    startRef.current = null
    setState({
      elapsedMs: 0,
      activeScene: getActiveReelScene(0),
      sceneProgress: 0,
      subtitle: getActiveSubtitle(0),
      isComplete: false,
    })
    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [runKey, tick])

  // Signal Playwright : animation démarrée (frame 0 = hook immédiat)
  useEffect(() => {
    if (state.elapsedMs >= 0) {
      document.querySelector("[data-reel-stage]")?.setAttribute("data-reel-ready", "1")
    }
  }, [state.elapsedMs])

  return state
}
