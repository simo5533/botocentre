"use client"

import { useRef, type RefObject } from "react"
import { FileText, Loader2, Mic, MicOff, Paperclip, Send, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { AgentIconButton } from "./AgentIconButton"

export type AgentComposerAttachment = {
  id: string
  name: string
  mimeType: string
  size: number
  dataUrl: string
}

type AgentComposerProps = {
  input: string
  busy: boolean
  isListening: boolean
  speechRecognitionSupported: boolean
  attachments?: AgentComposerAttachment[]
  onInputChange: (value: string) => void
  onSubmit: () => void
  onVoice: () => void
  onAttachFiles?: (files: FileList | null) => void
  onRemoveAttachment?: (id: string) => void
  inputRef?: RefObject<HTMLTextAreaElement | null>
}

export function AgentComposer({
  input,
  busy,
  isListening,
  speechRecognitionSupported,
  attachments = [],
  onInputChange,
  onSubmit,
  onVoice,
  onAttachFiles,
  onRemoveAttachment,
  inputRef,
}: AgentComposerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const canSend =
    !busy && !isListening && (input.trim().length > 0 || attachments.length > 0)

  return (
    <div className="agent-composer-wrap px-3 pt-2 sm:px-4">
      {isListening && (
        <p className="mb-2 flex items-center gap-2 text-xs font-medium text-[var(--agent-primary)]" role="status">
          <span className="agent-mic-pulse inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--agent-primary-soft)] ring-1 ring-[var(--agent-primary)]/30">
            <Mic className="h-4 w-4" strokeWidth={2} aria-hidden />
          </span>
          Je vous écoute…
        </p>
      )}

      {attachments.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-2" aria-label="Fichiers joints">
          {attachments.map((file) => {
            const isImage = file.mimeType.startsWith("image/")
            return (
              <li
                key={file.id}
                className="relative flex max-w-[180px] items-center gap-2 rounded-[var(--agent-radius-md)] border border-[var(--agent-border)] bg-[var(--agent-surface-elevated)] p-1.5 pr-7"
              >
                {isImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={file.dataUrl} alt="" className="h-10 w-10 rounded object-cover" />
                ) : (
                  <span className="flex h-10 w-10 items-center justify-center rounded bg-[var(--agent-primary-soft)] text-[var(--agent-primary)]">
                    <FileText className="h-4 w-4" aria-hidden />
                  </span>
                )}
                <span className="truncate text-[11px] text-[var(--agent-text)]" title={file.name}>
                  {file.name}
                </span>
                {onRemoveAttachment && (
                  <button
                    type="button"
                    className="absolute right-1 top-1 rounded-full p-0.5 text-[var(--agent-muted)] hover:bg-[var(--agent-surface-soft)] hover:text-[var(--agent-text)]"
                    aria-label={`Retirer ${file.name}`}
                    onClick={() => onRemoveAttachment(file.id)}
                    disabled={busy}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (canSend) onSubmit()
        }}
      >
        {onAttachFiles && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              className="sr-only"
              accept="image/*,.pdf,.doc,.docx,.txt,.csv,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/csv"
              multiple
              onChange={(e) => {
                onAttachFiles(e.target.files)
                e.target.value = ""
              }}
            />
            <AgentIconButton
              tone="dark"
              icon={Paperclip}
              label="Joindre une photo ou un document"
              onClick={() => fileInputRef.current?.click()}
              disabled={busy || isListening || attachments.length >= 3}
            />
          </>
        )}
        {speechRecognitionSupported && (
          <AgentIconButton
            tone="dark"
            icon={isListening ? MicOff : Mic}
            label={isListening ? "Arrêter l'écoute" : "Parler"}
            onClick={onVoice}
            disabled={busy}
            active={isListening}
          />
        )}
        <textarea
          ref={inputRef}
          rows={1}
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault()
              if (canSend) onSubmit()
            }
          }}
          placeholder={
            isListening
              ? "Écoute…"
              : attachments.length > 0
                ? "Ajouter un message (optionnel)…"
                : "Écrire, parler ou joindre un fichier…"
          }
          disabled={busy || isListening}
          aria-label="Message à l'agent IA"
          className="max-h-28 min-h-[44px] flex-1 resize-none rounded-[var(--agent-radius-lg)] border border-[var(--agent-border)] bg-[var(--agent-surface-elevated)] px-4 py-2.5 text-sm text-[var(--agent-text)] shadow-sm outline-none transition placeholder:text-[var(--agent-muted)] focus:border-[var(--agent-primary)]/40 focus:ring-2 focus:ring-[var(--agent-primary)]/15"
        />
        <button
          type="submit"
          disabled={!canSend}
          aria-label="Envoyer"
          className={cn(
            "agent-icon-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-0",
            canSend
              ? "bg-[var(--agent-primary)] text-white shadow-[0_4px_14px_rgba(77,141,255,0.35)] hover:brightness-110"
              : "bg-[var(--agent-surface-soft)] text-[var(--agent-muted)]",
          )}
        >
          {busy ? <Loader2 className="h-[18px] w-[18px] animate-spin" /> : <Send className="h-[18px] w-[18px]" strokeWidth={2} />}
        </button>
      </form>
    </div>
  )
}
