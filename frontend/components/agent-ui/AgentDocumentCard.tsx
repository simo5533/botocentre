"use client"

import { FileText, ExternalLink } from "lucide-react"
import { ChatLink } from "@/frontend/components/chat-core/ChatLink"
import type { ParsedDocumentLink } from "./parse-message-content"

type AgentDocumentCardProps = {
  link: ParsedDocumentLink
}

export function AgentDocumentCard({ link }: AgentDocumentCardProps) {
  const isPdf = link.kind === "pdf"
  return (
    <div className="mt-2 flex items-center gap-3 rounded-[var(--agent-radius-md)] border border-[var(--agent-border)] bg-[var(--agent-surface-soft)] p-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--agent-radius-sm)] bg-[var(--agent-primary-soft)] text-[var(--agent-primary)]">
        <FileText className="h-5 w-5" strokeWidth={1.75} aria-hidden />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-[var(--agent-text)]">{link.label}</p>
        <p className="text-[11px] text-[var(--agent-muted)]">{isPdf ? "Document PDF" : "Lien"}</p>
      </div>
      <ChatLink
        href={link.href}
        className="inline-flex shrink-0 items-center gap-1 rounded-[var(--agent-radius-sm)] bg-[var(--agent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-95"
      >
        {isPdf ? "Télécharger" : "Ouvrir"}
        {!isPdf && <ExternalLink className="h-3 w-3" aria-hidden />}
      </ChatLink>
    </div>
  )
}
