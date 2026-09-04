"use client"

import { cn } from "@/lib/utils"
import type { LucideIcon } from "lucide-react"

type AgentIconButtonProps = {
  icon: LucideIcon
  label: string
  onClick?: () => void
  tone?: "light" | "dark"
  active?: boolean
  disabled?: boolean
  className?: string
}

export function AgentIconButton({
  icon: Icon,
  label,
  onClick,
  tone = "dark",
  active = false,
  disabled = false,
  className,
}: AgentIconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "agent-icon-btn",
        tone === "light" ? "agent-icon-btn--light" : "agent-icon-btn--dark",
        active && tone === "dark" && "border-[var(--agent-primary)]/40 bg-[var(--agent-primary-soft)] text-[var(--agent-primary)]",
        active && tone === "light" && "bg-[#eef4ff] text-[var(--agent-primary)]",
        disabled && "opacity-45",
        className,
      )}
    >
      <Icon className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden />
    </button>
  )
}
