"use client"

import type { AgentTimelineStep } from "@/lib/agent/types"
import { Loader2, CheckCircle2, Circle } from "lucide-react"
import { cn } from "@/lib/utils"

const STATUS_LABEL: Record<AgentTimelineStep["status"], string> = {
  pending: "En attente",
  running: "En cours…",
  done: "Terminé",
  error: "Erreur",
}

type AgentTimelineProps = {
  steps: AgentTimelineStep[]
}

export function AgentTimeline({ steps }: AgentTimelineProps) {
  if (!steps.length) return null
  return (
    <ul className="mt-2 space-y-1 rounded-[var(--agent-radius-sm)] border border-[var(--agent-border)] bg-[var(--agent-surface-elevated)]/80 px-2.5 py-2">
      {steps.map((s) => (
        <li key={s.id} className="flex items-center justify-between gap-2 text-[11px] text-[var(--agent-muted)]">
          <span className="flex items-center gap-1.5">
            {s.status === "running" ? (
              <Loader2 className="h-3 w-3 animate-spin text-[var(--agent-primary)]" aria-hidden />
            ) : s.status === "done" ? (
              <CheckCircle2 className="h-3 w-3 text-[var(--agent-success)]" aria-hidden />
            ) : (
              <Circle className="h-3 w-3 opacity-40" aria-hidden />
            )}
            {s.label}
          </span>
          <span className={cn("capitalize", s.status === "done" && "text-[var(--agent-success)]")}>
            {STATUS_LABEL[s.status] ?? s.status}
          </span>
        </li>
      ))}
    </ul>
  )
}
