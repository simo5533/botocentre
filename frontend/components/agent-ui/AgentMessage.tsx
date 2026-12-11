"use client"

import { FileText, Volume2 } from "lucide-react"
import { AgentIALogo } from "@/frontend/components/ai-companion/AgentIALogo"
import { ChatTextContent } from "@/frontend/components/chat-core/ChatTextContent"
import type { AgentTimelineStep } from "@/lib/agent/types"
import { cn } from "@/lib/utils"
import { AgentConfirmationCard } from "./AgentConfirmationCard"
import { AgentDocumentCard } from "./AgentDocumentCard"
import { AgentScheduleCard } from "./AgentScheduleCard"
import { AgentTimeline } from "./AgentTimeline"
import {
  extractMarkdownLinks,
  parseScheduleGeneration,
  isErrorLikeMessage,
  isSuccessActionMessage,
} from "./parse-message-content"

export type AgentMessageAttachment = {
  name: string
  mimeType: string
  dataUrl?: string
}

export type AgentMessageData = {
  id: string
  role: "user" | "assistant" | "system"
  content: string
  attachments?: AgentMessageAttachment[]
  timeline?: AgentTimelineStep[]
  pendingActionId?: string | null
  confirmationSummary?: string | null
  usedFallback?: boolean
}

type AgentMessageProps = {
  message: AgentMessageData
  busy: boolean
  voiceEnabled: boolean
  speechSynthesisSupported: boolean
  onConfirm?: (pendingActionId: string) => void
  onCancel?: (pendingActionId: string) => void
  onSpeak?: (text: string) => void
}

export function AgentMessage({
  message,
  busy,
  voiceEnabled,
  speechSynthesisSupported,
  onConfirm,
  onCancel,
  onSpeak,
}: AgentMessageProps) {
  const isUser = message.role === "user"
  const schedule = !isUser ? parseScheduleGeneration(message.content) : null
  const docLinks = !isUser && !schedule ? extractMarkdownLinks(message.content) : []
  const showDocCards = docLinks.filter((l) => l.kind === "pdf" || l.label.toLowerCase().includes("télécharger"))

  return (
    <div
      className={cn(
        "agent-msg-enter flex gap-2",
        isUser ? "flex-row-reverse" : "flex-row",
      )}
    >
      {!isUser && (
        <div className="mt-0.5 shrink-0">
          <AgentIALogo size={30} variant="circle" tone="light" />
        </div>
      )}
      <div className={cn("max-w-[min(100%,520px)]", isUser && "ml-auto")}>
        <div
          className={cn(
            "rounded-[var(--agent-radius-md)] px-3.5 py-2.5 text-sm leading-relaxed",
            isUser
              ? "bg-[var(--agent-user-bubble)] text-white shadow-sm"
              : cn(
                  "bg-[var(--agent-surface-soft)] text-[var(--agent-text)] ring-1 ring-[var(--agent-border)]",
                  !isUser && isErrorLikeMessage(message.content) && "ring-[var(--agent-danger)]/25 bg-[#fef8f8]",
                  !isUser && isSuccessActionMessage(message.content) && "ring-[var(--agent-success)]/20 bg-[#e7f7f0]",
                ),
          )}
        >
          {message.attachments && message.attachments.length > 0 && (
            <div className={cn("mb-2 flex flex-wrap gap-2", message.content.trim() && "mb-2")}>
              {message.attachments.map((file, idx) => {
                const isImage = file.mimeType.startsWith("image/") && file.dataUrl
                return isImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={`${file.name}-${idx}`}
                    src={file.dataUrl}
                    alt={file.name}
                    className="max-h-36 max-w-[200px] rounded-md object-cover ring-1 ring-white/30"
                  />
                ) : (
                  <span
                    key={`${file.name}-${idx}`}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px]",
                      isUser ? "bg-white/15 text-white" : "bg-[var(--agent-surface-elevated)] text-[var(--agent-text)]",
                    )}
                  >
                    <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    <span className="truncate max-w-[140px]">{file.name}</span>
                  </span>
                )
              })}
            </div>
          )}

          {message.content.trim() ? (
            <ChatTextContent
              text={message.content}
              className="text-sm"
              linkClassName={
                isUser ? "text-white/95 underline hover:text-white" : "text-[var(--agent-primary)] hover:underline"
              }
            />
          ) : null}

          {schedule && <AgentScheduleCard schedule={schedule} />}

          {showDocCards.length > 0 && (
            <div className="space-y-2">
              {showDocCards.map((link) => (
                <AgentDocumentCard key={link.href + link.label} link={link} />
              ))}
            </div>
          )}

          {message.usedFallback && (
            <p className="mt-2 text-[10px] text-[var(--agent-muted)]">Mode hors modèle local — écritures actives</p>
          )}

          {message.timeline && message.timeline.length > 0 && <AgentTimeline steps={message.timeline} />}

          {message.pendingActionId && onConfirm && onCancel && (
            <AgentConfirmationCard
              summary={message.confirmationSummary ?? message.content.slice(0, 200)}
              busy={busy}
              onConfirm={() => onConfirm(message.pendingActionId!)}
              onCancel={() => onCancel(message.pendingActionId!)}
            />
          )}
        </div>

        {!isUser &&
          message.id !== "welcome" &&
          voiceEnabled &&
          speechSynthesisSupported &&
          onSpeak &&
          !message.pendingActionId && (
            <button
              type="button"
              onClick={() => onSpeak(message.content)}
              className="mt-1.5 inline-flex h-9 min-h-[36px] items-center gap-1.5 rounded-[var(--agent-radius-sm)] border border-[var(--agent-border)] bg-white px-2.5 text-[11px] font-medium text-[var(--agent-muted)] transition hover:border-[var(--agent-primary)]/30 hover:bg-[var(--agent-primary-soft)] hover:text-[var(--agent-primary)]"
            >
              <Volume2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
              Relire
            </button>
          )}
      </div>
    </div>
  )
}
