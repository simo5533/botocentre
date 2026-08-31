"use client"

import Image from "next/image"
import { AGENT_IA_LOGO_ALT, AGENT_IA_LOGO_SRC } from "@/lib/agent-branding"
import { cn } from "@/lib/utils"

type AgentIALogoProps = {
  size?: number
  className?: string
  priority?: boolean
}

export function AgentIALogo({ size = 40, className, priority = false }: AgentIALogoProps) {
  return (
    <Image
      src={AGENT_IA_LOGO_SRC}
      alt={AGENT_IA_LOGO_ALT}
      width={size}
      height={size}
      priority={priority}
      className={cn("object-contain", className)}
    />
  )
}
