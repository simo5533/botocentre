"use client"

import { BookOpen } from "lucide-react"
import type { AICompanionPortal } from "./types"
import { AGENT_PROMPT_CATALOG, insertTextForPrompt, type AgentPromptItem } from "./agent-prompt-catalog"

type AgentPromptBookProps = {
  portal: AICompanionPortal
  onSelect: (text: string) => void
}

const PORTAL_HINT: Record<AICompanionPortal, string> = {
  admin: "Prompts que l’admin peut entrer",
  prof: "Prompts que le professeur peut entrer",
  student: "Prompts que l’élève peut entrer",
  parent: "Prompts que le parent peut entrer",
}

export function AgentPromptBook({ portal, onSelect }: AgentPromptBookProps) {
  const groups = AGENT_PROMPT_CATALOG[portal]

  return (
    <div className="agent-prompt-book" role="region" aria-label="Prompts disponibles">
      <div className="mb-3 flex items-start gap-2">
        <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[var(--agent-primary)]" aria-hidden />
        <div>
          <p className="text-sm font-semibold text-[var(--agent-text)]">Prompts disponibles</p>
          <p className="text-[11px] leading-snug text-[var(--agent-muted)]">{PORTAL_HINT[portal]}</p>
        </div>
      </div>
      <div className="space-y-4">
        {groups.map((group) => (
          <section key={group.title}>
            <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--agent-muted)]">
              {group.title}
            </h3>
            <ul className="space-y-1.5">
              {group.items.map((item) => (
                <PromptRow key={item.template} item={item} onSelect={onSelect} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}

function PromptRow({
  item,
  onSelect,
}: {
  item: AgentPromptItem
  onSelect: (text: string) => void
}) {
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(insertTextForPrompt(item))}
        className="w-full rounded-[var(--agent-radius-sm)] border border-[var(--agent-border)] bg-[var(--agent-surface-elevated)] px-2.5 py-2 text-left transition hover:border-[var(--agent-primary)]/35 hover:bg-[var(--agent-primary-soft)]/70"
      >
        <span className="block font-mono text-[12px] font-medium leading-snug text-[var(--agent-text)]">
          {item.template}
        </span>
        {item.example ? (
          <span className="mt-0.5 block text-[11px] text-[var(--agent-muted)]">Ex. {item.example}</span>
        ) : null}
      </button>
    </li>
  )
}
