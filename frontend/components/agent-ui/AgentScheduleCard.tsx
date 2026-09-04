"use client"

import { Calendar, Download } from "lucide-react"
import Link from "next/link"
import { ChatLink } from "@/frontend/components/chat-core/ChatLink"
import type { ParsedScheduleResult } from "./parse-message-content"

type AgentScheduleCardProps = {
  schedule: ParsedScheduleResult
}

export function AgentScheduleCard({ schedule }: AgentScheduleCardProps) {
  return (
    <div className="agent-card-enter mt-2 rounded-[var(--agent-radius-md)] border border-[var(--agent-border)] bg-[var(--agent-surface-soft)] p-3">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--agent-radius-sm)] bg-[var(--agent-primary-soft)] text-[var(--agent-primary)]">
          <Calendar className="h-5 w-5" strokeWidth={1.75} aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[var(--agent-text)]">{schedule.className}</p>
          {schedule.annee && <p className="text-xs text-[var(--agent-muted)]">{schedule.annee}</p>}
          {schedule.createdCount != null && (
            <p className="mt-1 text-xs text-[var(--agent-success)]">{schedule.createdCount} créneau(x) créé(s)</p>
          )}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {schedule.viewHref && (
          <Link
            href={schedule.viewHref}
            className="rounded-[var(--agent-radius-sm)] border border-[var(--agent-border)] px-3 py-1.5 text-xs font-medium text-[var(--agent-text)] hover:bg-[var(--agent-surface-elevated)]"
          >
            Voir la grille
          </Link>
        )}
        {schedule.pdfHref && (
          <ChatLink
            href={schedule.pdfHref}
            className="inline-flex items-center gap-1 rounded-[var(--agent-radius-sm)] bg-[var(--agent-primary)] px-3 py-1.5 text-xs font-semibold text-white"
          >
            <Download className="h-3 w-3" aria-hidden />
            Télécharger PDF
          </ChatLink>
        )}
      </div>
    </div>
  )
}
