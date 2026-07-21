"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { TOTAL_DURATION_MS, getActiveScene, getSceneProgress, type MotionScene } from "@/lib/motion-botoschool/timeline"

export type TimelineState = {
  elapsedMs: number
  activeScene: MotionScene
  sceneProgress: number
  isComplete: boolean
}

export function useMotionTimeline(runKey: number) {
  const [state, setState] = useState<TimelineState>(() => ({
    elapsedMs: 0,
    activeScene: getActiveScene(0),
    sceneProgress: 0,
    isComplete: false,
  }))
  const startRef = useRef<number | null>(null)
  const rafRef = useRef<number | null>(null)

  const tick = useCallback((timestamp: number) => {
    if (startRef.current === null) startRef.current = timestamp
    const elapsed = timestamp - startRef.current
    const clamped = Math.min(elapsed, TOTAL_DURATION_MS)
    const activeScene = getActiveScene(clamped)

    setState({
      elapsedMs: clamped,
      activeScene,
      sceneProgress: getSceneProgress(clamped, activeScene),
      isComplete: clamped >= TOTAL_DURATION_MS,
    })

    if (clamped < TOTAL_DURATION_MS) {
      rafRef.current = requestAnimationFrame(tick)
    }
  }, [])

  useEffect(() => {
    startRef.current = null
    setState({
      elapsedMs: 0,
      activeScene: getActiveScene(0),
      sceneProgress: 0,
      isComplete: false,
    })
    rafRef.current = requestAnimationFrame(tick)

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [runKey, tick])

  return state
}
