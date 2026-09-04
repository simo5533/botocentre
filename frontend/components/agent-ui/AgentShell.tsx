"use client"

import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

type AgentShellProps = {
  id?: string
  variant: "page" | "fab"
  role?: string
  ariaLabel?: string
  className?: string
  children: ReactNode
  keyboardOffset?: number
}

export function AgentShell({
  id,
  variant,
  role,
  ariaLabel,
  className,
  children,
  keyboardOffset = 0,
}: AgentShellProps) {
  const isPage = variant === "page"

  return (
    <div
      id={id}
      role={role}
      aria-label={ariaLabel}
      style={keyboardOffset > 0 ? { paddingBottom: keyboardOffset } : undefined}
      className={cn(
        "agent-shell",
        isPage ? "agent-shell--page" : "agent-shell--fab-mobile sm:agent-shell--fab-desktop fixed z-[61] sm:inset-auto sm:bottom-24 sm:right-4 sm:top-auto sm:h-[min(640px,78dvh)] sm:w-[min(420px,100vw-2rem)] sm:rounded-[var(--agent-radius-lg)] sm:border sm:border-[var(--agent-border)] sm:shadow-[var(--agent-shadow)]",
        !isPage && "inset-x-0 bottom-0 top-0 sm:top-auto",
        className,
      )}
    >
      <div className="agent-shell__feather" aria-hidden />
      <div className="agent-shell__body">{children}</div>
    </div>
  )
}
