"use client"

import { Volume2, VolumeX, X } from "lucide-react"
import { AgentIALogo } from "@/frontend/components/ai-companion/AgentIALogo"
import type { AICompanionPortal } from "./types"

type AgentHeaderProps = {
  portal: AICompanionPortal
  contextBadge: string
  modelHint: string | null
  voiceEnabled: boolean
  speechSynthesisSupported: boolean
  isPageVariant: boolean
  pendingBadge: boolean
  ready?: boolean
  onToggleVoice: () => void
  onClose?: () => void
}

const PORTAL_LABEL: Record<AICompanionPortal, string> = {
  admin: "Administration",
  prof: "Professeur",
  student: "Élève",
  parent: "Parent",
}

export function AgentHeader({
  portal,
  contextBadge,
  modelHint,
  voiceEnabled,
  speechSynthesisSupported,
  isPageVariant,
  pendingBadge,
  ready = true,
  onToggleVoice,
  onClose,
}: AgentHeaderProps) {
  return (
    <header className="flex shrink-0 items-center gap-2.5 border-b border-[var(--agent-border)] bg-gradient-to-b from-[var(--agent-surface-soft)] to-[var(--agent-surface)] px-3 py-2.5 sm:px-4 sm:py-3">
      <div className="relative shrink-0">
        <AgentIALogo size={isPageVariant ? 40 : 36} variant="rounded" priority={isPageVariant} />
        {pendingBadge && (
          <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[var(--agent-warning)] ring-2 ring-white" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-[var(--agent-text)]">Agent IA BotoSchool</p>
        <p className="truncate text-[11px] text-[var(--agent-muted)]">
          {PORTAL_LABEL[portal]}
          {contextBadge ? ` · ${contextBadge}` : ""}
          {ready && (
            <span className="ml-1 inline-flex items-center gap-1 text-[var(--agent-success)]">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--agent-success)]" aria-hidden />
              Prêt
            </span>
          )}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-0.5">
        {modelHint && (
          <span className="mr-1 hidden rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 ring-1 ring-amber-200 sm:inline">
            Hors modèle local
          </span>
        )}
        {speechSynthesisSupported && (
          <button
            type="button"
            aria-label={voiceEnabled ? "Désactiver la voix" : "Activer la voix"}
            onClick={onToggleVoice}
            className="flex h-11 w-11 items-center justify-center rounded-[var(--agent-radius-sm)] text-[var(--agent-muted)] hover:bg-[var(--agent-surface-soft)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--agent-primary)]"
          >
            {voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
        )}
        {!isPageVariant && onClose && (
          <button
            type="button"
            aria-label="Fermer l'agent"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-[var(--agent-radius-sm)] text-[var(--agent-muted)] hover:bg-[var(--agent-surface-soft)]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </header>
  )
}
