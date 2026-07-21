"use client"

import { SocialPostCard } from "@/frontend/components/social-botoschool/SocialPostCard"
import { getSocialPost, type SocialPostId } from "@/lib/social-botoschool/posts"
import type { SocialFormat } from "@/lib/social-botoschool/dimensions"
import { Suspense } from "react"
import { useSearchParams } from "next/navigation"

function SocialPostExportContent() {
  const params = useSearchParams()
  const postId = Math.min(Math.max(Number(params.get("post") || 1), 1), 4) as SocialPostId
  const format = (params.get("format") === "square" ? "square" : "feed") as SocialFormat
  const post = getSocialPost(postId)

  return (
    <div className="flex min-h-dvh items-start justify-center bg-[#888] p-0">
      <SocialPostCard post={post} format={format} exportMode className="shadow-none ring-0" />
    </div>
  )
}

/** Page export PNG — /social-botoschool/export?post=1&format=feed */
export default function SocialPostExportPage() {
  return (
    <Suspense fallback={null}>
      <SocialPostExportContent />
    </Suspense>
  )
}
