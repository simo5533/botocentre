"use client"

import type { RefObject } from "react"
import { Loader2, Mic, MicOff, Plus, Send } from "lucide-react"
import { cn } from "@/lib/utils"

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
          <span className="agent-mic-pulse inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--agent-primary-soft)]">
            <Mic className="h-4 w-4" aria-hidden />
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
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--agent-border)] text-[var(--agent-muted)] sm:flex"
          disabled
        >
          <Plus className="h-4 w-4" />
        </button>
        {speechRecognitionSupported && (
          <button
            type="button"
            disabled={busy}
            onClick={onVoice}
            aria-label={isListening ? "Arrêter l'écoute" : "Parler"}
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition",
              isListening
                ? "agent-mic-pulse border-[var(--agent-primary)] bg-[var(--agent-primary-soft)] text-[var(--agent-primary)]"
                : "border-[var(--agent-border)] bg-[var(--agent-surface)] text-[var(--agent-muted)] hover:bg-[var(--agent-surface-soft)]",
            )}
          >
            {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>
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
          className="max-h-28 min-h-[44px] flex-1 resize-none rounded-[var(--agent-radius-lg)] border border-[var(--agent-border)] bg-[var(--agent-surface-soft)] px-4 py-2.5 text-sm text-[var(--agent-text)] shadow-sm outline-none transition placeholder:text-[var(--agent-muted)] focus:border-[var(--agent-primary)]/40 focus:ring-2 focus:ring-[var(--agent-primary)]/15"
        />
        <button
          type="submit"
          disabled={!canSend}
          aria-label="Envoyer"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--agent-primary)] text-white transition hover:opacity-95 disabled:opacity-35 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--agent-primary)]"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </button>
      </form>
    </div>
  )
}
