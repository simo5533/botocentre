"use client"

import { AnimatePresence, motion } from "framer-motion"
import type { SceneKey } from "@/lib/motion-botoschool/timeline"
import { Scene01Intro } from "./scenes/Scene01Intro"
import { Scene02Problems } from "./scenes/Scene02Problems"
import { Scene03Portal } from "./scenes/Scene03Portal"
import { Scene04Modules } from "./scenes/Scene04Modules"
import { Scene05Intelligent } from "./scenes/Scene05Intelligent"
import { Scene06Transport } from "./scenes/Scene06Transport"
import { Scene07Benefits } from "./scenes/Scene07Benefits"
import { Scene08CTA } from "./scenes/Scene08CTA"

type SceneRendererProps = {
  sceneKey: SceneKey
  progress: number
}

const sceneTransition = {
  initial: { opacity: 0, filter: "blur(8px)" },
  animate: { opacity: 1, filter: "blur(0px)" },
  exit: { opacity: 0, filter: "blur(8px)" },
  transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
}

export function SceneRenderer({ sceneKey, progress }: SceneRendererProps) {
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={sceneKey}
        className="absolute inset-0"
        {...sceneTransition}
      >
        {sceneKey === "intro" && <Scene01Intro progress={progress} />}
        {sceneKey === "problems" && <Scene02Problems progress={progress} />}
        {sceneKey === "portal" && <Scene03Portal progress={progress} />}
        {sceneKey === "modules" && <Scene04Modules progress={progress} />}
        {sceneKey === "intelligent" && <Scene05Intelligent progress={progress} />}
        {sceneKey === "transport" && <Scene06Transport progress={progress} />}
        {sceneKey === "benefits" && <Scene07Benefits progress={progress} />}
        {sceneKey === "cta" && <Scene08CTA progress={progress} />}
      </motion.div>
    </AnimatePresence>
  )
}
