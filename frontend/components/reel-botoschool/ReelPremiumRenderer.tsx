"use client"

import type { ReelSceneKey } from "@/lib/reel-botoschool/timeline"
import {
  ReelSceneHook,
  ReelSceneProblem,
  ReelSceneSolution,
  ReelScenePlatform,
  ReelSceneBenefits,
  ReelSceneCta,
} from "./ReelPremiumScenes"

type Props = {
  sceneKey: ReelSceneKey
  scene: import("@/lib/reel-botoschool/timeline").ReelScene
  progress: number
  elapsedMs: number
}

/** Rendu direct sans AnimatePresence — évite le trou noir entre scènes */
export function ReelPremiumRenderer({ sceneKey, scene, progress, elapsedMs }: Props) {
  const props = { scene, progress, elapsedMs }

  return (
    <div className="absolute inset-0">
      {sceneKey === "hook" && <ReelSceneHook {...props} />}
      {sceneKey === "problem" && <ReelSceneProblem {...props} />}
      {sceneKey === "solution" && <ReelSceneSolution {...props} />}
      {sceneKey === "platform" && <ReelScenePlatform {...props} />}
      {sceneKey === "benefits" && <ReelSceneBenefits {...props} />}
      {sceneKey === "cta" && <ReelSceneCta {...props} />}
    </div>
  )
}
