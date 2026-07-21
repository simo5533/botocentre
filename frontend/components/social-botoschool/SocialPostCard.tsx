"use client"

import type { SocialPostData } from "@/lib/social-botoschool/posts"
import type { SocialFormat } from "@/lib/social-botoschool/dimensions"
import { SocialPostFrame } from "./SocialPostFrame"
import { SocialPostVisualProblem } from "./visuals/SocialPostVisualProblem"
import { SocialPostVisualSolution } from "./visuals/SocialPostVisualSolution"
import { SocialPostVisualIntelligent } from "./visuals/SocialPostVisualIntelligent"
import { SocialPostVisualDemo } from "./visuals/SocialPostVisualDemo"

type SocialPostCardProps = {
  post: SocialPostData
  format?: SocialFormat
  exportMode?: boolean
  className?: string
  dataPostId?: number
}

/** Carte post social — visuel premium prêt à capturer */
export function SocialPostCard({
  post,
  format = "feed",
  exportMode = false,
  className,
  dataPostId,
}: SocialPostCardProps) {
  return (
    <SocialPostFrame format={format} exportMode={exportMode} className={className} dataPostId={dataPostId ?? post.id}>
      {post.theme === "problem" && <SocialPostVisualProblem post={post} format={format} />}
      {post.theme === "solution" && <SocialPostVisualSolution post={post} format={format} />}
      {post.theme === "intelligent" && <SocialPostVisualIntelligent post={post} format={format} />}
      {post.theme === "demo" && <SocialPostVisualDemo post={post} format={format} />}
    </SocialPostFrame>
  )
}
