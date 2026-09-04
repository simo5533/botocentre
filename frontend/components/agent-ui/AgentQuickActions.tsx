"use client"

type AgentQuickActionsProps = {
  suggestions: string[]
  disabled?: boolean
  onSelect: (text: string) => void
  variant?: "chips" | "scroll"
}

export function AgentQuickActions({
  suggestions,
  disabled,
  onSelect,
  variant = "chips",
}: AgentQuickActionsProps) {
  if (!suggestions.length) return null
  const items = suggestions.slice(0, 4)

  if (variant === "scroll") {
    return (
      <div className="shrink-0 border-t border-[var(--agent-border)] px-3 py-2 sm:hidden">
        <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {items.map((s) => (
            <button
              key={s}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(s)}
              className="shrink-0 rounded-full border border-[var(--agent-border)] bg-[var(--agent-surface-soft)] px-3 py-1.5 text-[11px] font-medium text-[var(--agent-text)] transition hover:border-[var(--agent-primary)]/35 hover:bg-[var(--agent-surface-elevated)]"
            >
              {s}
            </button>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="hidden shrink-0 flex-wrap gap-1.5 border-t border-[var(--agent-border)] px-3 py-2 sm:flex sm:px-4">
      {items.map((s) => (
        <button
          key={s}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(s)}
          className="rounded-full border border-[var(--agent-primary)]/25 bg-[var(--agent-primary-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--agent-primary)] transition hover:border-[var(--agent-primary)]/40 hover:bg-[var(--agent-primary-soft)] disabled:opacity-50"
        >
          {s}
        </button>
      ))}
    </div>
  )
}
