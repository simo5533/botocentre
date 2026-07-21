"use client"

import { MotionVideoBackground } from "./MotionVideoBackground"
import { MotionVideoStage } from "./MotionVideoStage"
import { SceneRenderer } from "./SceneRenderer"
import { useMotionTimeline } from "./useMotionTimeline"

type MotionBotoSchoolVideoProps = {
  runKey: number
}

/**
 * Composant principal — timeline ~60 s, 8 scènes animées.
 * Format 1920×1080, auto-play au montage, rejouable via runKey.
 */
export function MotionBotoSchoolVideo({ runKey }: MotionBotoSchoolVideoProps) {
  const { activeScene, sceneProgress } = useMotionTimeline(runKey)

  return (
    <MotionVideoStage>
      <div className="relative h-full w-full overflow-hidden bg-[#f4f8ff]">
        <MotionVideoBackground />
        <SceneRenderer sceneKey={activeScene.key} progress={sceneProgress} />
      </div>
    </MotionVideoStage>
  )
}
