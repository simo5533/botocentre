"use client"

import { ReelBotoSchoolVideo } from "@/frontend/components/reel-botoschool/ReelBotoSchoolVideo"
import { Suspense } from "react"
import { useSearchParams } from "next/navigation"

function ReelExportView() {
  const params = useSearchParams()
  const record = params.get("record")
  const showSubtitles = record !== "0"

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#111]">
      <ReelBotoSchoolVideo runKey={0} exportMode showSubtitles={showSubtitles} />
    </div>
  )
}

export default function ReelsBotoSchoolPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#020918]" />}>
      <ReelExportView />
    </Suspense>
  )
}
