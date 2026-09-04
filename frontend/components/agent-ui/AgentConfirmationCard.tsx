"use client"

import { AlertTriangle } from "lucide-react"

type AgentConfirmationCardProps = {
  summary?: string | null
  busy: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function AgentConfirmationCard({
  summary,
  busy,
  onConfirm,
  onCancel,
}: AgentConfirmationCardProps) {
  return (
    <div className="mt-3 rounded-[var(--agent-radius-md)] border border-[var(--agent-warning)]/35 bg-[#2a2418] p-3">
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--agent-warning)]" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--agent-warning)]">
            Confirmation requise
          </p>
          {summary && <p className="mt-1 text-sm font-medium text-[var(--agent-text)]">{summary}</p>}
          <p className="mt-2 text-xs text-[var(--agent-muted)]">Cette action nécessite votre confirmation.</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={onCancel}
          className="min-h-[44px] flex-1 rounded-[var(--agent-radius-sm)] border border-[var(--agent-border)] px-4 py-2 text-sm font-medium text-[var(--agent-text)] hover:bg-[var(--agent-surface-elevated)] sm:flex-none"
        >
          Annuler
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onConfirm}
          className="min-h-[44px] flex-1 rounded-[var(--agent-radius-sm)] bg-[var(--agent-danger)] px-4 py-2 text-sm font-semibold text-white hover:opacity-95 sm:flex-none"
        >
          Confirmer
        </button>
      </div>
    </div>
  )
}
