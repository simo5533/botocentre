"use client"

import { AgentIALogo } from "@/frontend/components/ai-companion/AgentIALogo"
import type { EmptyAction } from "./AgentSidebar"

type AgentEmptyStateProps = {
  actions: EmptyAction[]
  onAction: (prompt: string) => void
  disabled?: boolean
}

export function AgentEmptyState({ actions, onAction, disabled }: AgentEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-8 text-center sm:py-12">
      <div className="relative">
        <div
          className="absolute inset-0 -m-6 rounded-full bg-[var(--agent-primary)]/5 blur-2xl"
          aria-hidden
        />
        <div className="agent-mascot-float relative">
          <AgentIALogo size={72} variant="circle" priority tone="light" />
        </div>
      </div>
      <h2 className="mt-5 text-lg font-semibold text-[var(--agent-text)]">Que souhaitez-vous faire ?</h2>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-[var(--agent-muted)]">
        Je réponds uniquement aux questions sur Boto Center. Vous pouvez aussi m’envoyer une photo, un PDF ou un document.
      </p>
      <div className="mt-6 grid w-full max-w-md grid-cols-2 gap-2 sm:gap-3">
        {actions.slice(0, 4).map(({ id, icon: Icon, title, subtitle, prompt }) => (
          <button
            key={id}
            type="button"
            disabled={disabled}
            onClick={() => onAction(prompt)}
            className="flex min-h-[72px] flex-col items-start rounded-[var(--agent-radius-md)] border border-[var(--agent-border)] bg-[var(--agent-surface-elevated)] p-3 text-left transition hover:border-[var(--agent-primary)]/30 hover:bg-[var(--agent-primary-soft)]/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--agent-primary)] disabled:opacity-50"
          >
            <span className="mb-1.5 flex h-8 w-8 items-center justify-center rounded-[var(--agent-radius-sm)] bg-[var(--agent-primary-soft)] text-[var(--agent-primary)]">
              <Icon className="h-4 w-4" strokeWidth={2} aria-hidden />
            </span>
            <span className="text-sm font-semibold text-[var(--agent-text)]">{title}</span>
            <span className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[var(--agent-muted)]">{subtitle}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
