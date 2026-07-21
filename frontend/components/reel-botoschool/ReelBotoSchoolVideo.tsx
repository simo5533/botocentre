"use client"

import { ReelVideoStage } from "./ReelVideoStage"
import { ReelPremiumRenderer } from "./ReelPremiumRenderer"
import { ReelSubtitleOverlay } from "./ReelSubtitleOverlay"
import { useReelTimeline } from "./useReelTimeline"
import { ReelBrandBackground, ReelPlumeFullSweep, ReelPlumeGuide } from "./ReelPlumeBrand"
import { sceneBoundaryPlume } from "@/lib/reel-botoschool/beat-sheet"

type ReelBotoSchoolVideoProps = {
  runKey?: number
  exportMode?: boolean
  showSubtitles?: boolean
}

/** Vidéo Reel v6 — plume IA permanente · enveloppe héro · style papier/encre */
export function ReelBotoSchoolVideo({
  runKey = 0,
  exportMode = false,
  showSubtitles = true,
}: ReelBotoSchoolVideoProps) {
  const { activeScene, sceneProgress, subtitle, elapsedMs } = useReelTimeline(runKey)
  const plumePush = sceneBoundaryPlume(elapsedMs)

  return (
    <ReelVideoStage exportMode={exportMode}>
      <div className="relative h-full w-full overflow-hidden bg-[#010812]">
        <ReelBrandBackground elapsedMs={elapsedMs} />
        <ReelPremiumRenderer
          sceneKey={activeScene.key}
          scene={activeScene}
          progress={sceneProgress}
          elapsedMs={elapsedMs}
        />
        <ReelPlumeGuide elapsedMs={elapsedMs} />
        {plumePush >= 0 ? <ReelPlumeFullSweep progress={plumePush} /> : null}
        {showSubtitles ? <ReelSubtitleOverlay subtitle={subtitle} elapsedMs={elapsedMs} /> : null}
      </div>
    </ReelVideoStage>
  )
}
