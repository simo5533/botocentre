"use client"

import Image from "next/image"
import { AGENT_IA_LOGO_ALT, AGENT_IA_LOGO_SRC } from "@/lib/agent-branding"
import { cn } from "@/lib/utils"

type AgentIALogoVariant = "circle" | "rounded" | "square"
type AgentIALogoTone = "light" | "dark"

type AgentIALogoProps = {
  size?: number
  className?: string
  priority?: boolean
  variant?: AgentIALogoVariant
  tone?: AgentIALogoTone
}

const VARIANT_CLASS: Record<AgentIALogoVariant, string> = {
  circle: "rounded-full",
  rounded: "rounded-xl",
  square: "rounded-lg",
}

const TONE_CLASS: Record<AgentIALogoTone, string> = {
  light: "bg-gradient-to-br from-[#f5f9ff] via-white to-[#dceaff] ring-1 ring-[#1e63e9]/20 shadow-[0_2px_8px_rgba(30,99,233,0.12)]",
  dark: "bg-gradient-to-br from-[#2e4668] via-[#283f60] to-[#223552] ring-1 ring-white/12 shadow-[0_2px_10px_rgba(15,30,55,0.18)]",
}

export function AgentIALogo({
  size = 40,
  className,
  priority = false,
  variant = "rounded",
  tone = "light",
}: AgentIALogoProps) {
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden",
        VARIANT_CLASS[variant],
        TONE_CLASS[tone],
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
        draggable={false}
        className="pointer-events-none object-cover object-[50%_42%] scale-[1.02] select-none"
      />
    </span>
  )
}
