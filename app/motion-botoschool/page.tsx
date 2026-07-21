"use client"

import { MotionBotoSchoolVideo } from "@/frontend/components/motion-botoschool/MotionBotoSchoolVideo"
import { RotateCcw } from "lucide-react"
import { Suspense, useCallback, useState } from "react"
import { useSearchParams } from "next/navigation"

function MotionBotoSchoolPageContent() {
  const [runKey, setRunKey] = useState(0)
  const searchParams = useSearchParams()
  const isRecordMode = searchParams.get("record") === "1"

  const handleReplay = useCallback(() => {
    setRunKey((k) => k + 1)
  }, [])

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-[#f4f8ff]">
      <MotionBotoSchoolVideo runKey={runKey} />

      {!isRecordMode ? (
        <button
          type="button"
          onClick={handleReplay}
          className="absolute bottom-6 right-6 z-[110] flex items-center gap-2 rounded-full border border-[#2563EB]/20 bg-white/90 px-5 py-2.5 text-sm font-semibold text-[#102A43] shadow-md backdrop-blur-md transition hover:bg-white"
          aria-label="Rejouer l'animation"
        >
          <RotateCcw className="h-4 w-4" />
          Rejouer l&apos;animation
        </button>
      ) : null}
    </div>
  )
}

/**
 * Page motion commerciale BotoSchool — isolée, sans scroll, prête pour OBS.
 * Route : /motion-botoschool
 * ?record=1 — mode enregistrement (masque le bouton replay)
 */
export default function MotionBotoSchoolPage() {
  return (
    <Suspense fallback={<div className="fixed inset-0 bg-[#f4f8ff]" aria-hidden />}>
      <MotionBotoSchoolPageContent />
    </Suspense>
  )
}
