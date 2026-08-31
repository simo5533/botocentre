"use client"

import Image from "next/image"
import { AGENT_IA_LOGO_ALT, AGENT_IA_LOGO_SRC } from "@/lib/agent-branding"
import { cn } from "@/lib/utils"

type AgentIALogoVariant = "circle" | "rounded" | "square"

type AgentIALogoProps = {
  size?: number
  className?: string
  priority?: boolean
  variant?: AgentIALogoVariant
}

const VARIANT_CLASS: Record<AgentIALogoVariant, string> = {
  circle: "rounded-full",
  rounded: "rounded-xl",
  square: "rounded-lg",
}

export function AgentIALogo({
  size = 40,
  className,
  priority = false,
  variant = "rounded",
}: AgentIALogoProps) {
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden",
        "bg-gradient-to-br from-[#F5F9FF] via-white to-[#DCEAFF]",
        "ring-1 ring-[#1D6FFF]/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]",
        VARIANT_CLASS[variant],
        className,
      )}
      style={{ width: size, height: size }}
    >
      <Image
        src={AGENT_IA_LOGO_SRC}
        alt={AGENT_IA_LOGO_ALT}
        fill
        sizes={`${size}px`}
        priority={priority}
        className="object-cover object-[50%_42%] scale-[1.14]"
      />
    </span>
  )
}
