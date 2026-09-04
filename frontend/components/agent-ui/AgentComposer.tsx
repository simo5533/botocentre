"use client"

import type { RefObject } from "react"
import { Loader2, Mic, MicOff, Send } from "lucide-react"
import { cn } from "@/lib/utils"
import { AgentIconButton } from "./AgentIconButton"

type AgentComposerProps = {
  input: string
  busy: boolean
  isListening: boolean
  speechRecognitionSupported: boolean
  onInputChange: (value: string) => void
  onSubmit: () => void
  onVoice: () => void
  inputRef?: RefObject<HTMLTextAreaElement | null>
}

export function AgentComposer({
  input,
  busy,
  isListening,
  speechRecognitionSupported,
  onInputChange,
  onSubmit,
  onVoice,
  inputRef,
}: AgentComposerProps) {
  const canSend = !busy && !isListening && input.trim().length > 0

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
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (canSend) onSubmit()
        }}
      >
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
          placeholder={isListening ? "Écoute…" : "Écrire ou parler…"}
          disabled={busy || isListening}
          aria-label="Message à l'agent IA"
          className="max-h-28 min-h-[44px] flex-1 resize-none rounded-[var(--agent-radius-lg)] border border-[var(--agent-border)] bg-[var(--agent-surface-soft)] px-4 py-2.5 text-sm text-[var(--agent-text)] shadow-inner outline-none transition placeholder:text-[var(--agent-muted)] focus:border-[var(--agent-primary)]/50 focus:ring-2 focus:ring-[var(--agent-primary)]/20"
        />
        <button
          type="submit"
          disabled={!canSend}
          aria-label="Envoyer"
          className={cn(
            "agent-icon-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-0",
            canSend
              ? "bg-[var(--agent-primary)] text-white shadow-[0_4px_14px_rgba(77,141,255,0.35)] hover:brightness-110"
              : "bg-[var(--agent-surface-elevated)] text-[var(--agent-muted)]",
          )}
        >
          {busy ? <Loader2 className="h-[18px] w-[18px] animate-spin" /> : <Send className="h-[18px] w-[18px]" strokeWidth={2} />}
        </button>
      </form>
    </div>
  )
}
