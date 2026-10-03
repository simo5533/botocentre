"use client"

import { BookOpen, Volume2, VolumeX, X } from "lucide-react"
import { AgentIALogo } from "@/frontend/components/ai-companion/AgentIALogo"
import type { AICompanionPortal } from "./types"
import { AgentIconButton } from "./AgentIconButton"

type AgentHeaderProps = {
  portal: AICompanionPortal
  contextBadge: string
  modelHint: string | null
  voiceEnabled: boolean
  speechSynthesisSupported: boolean
  isPageVariant: boolean
  pendingBadge: boolean
  ready?: boolean
  bookOpen?: boolean
  onToggleBook?: () => void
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
  bookOpen = false,
  onToggleBook,
  onToggleVoice,
  onClose,
}: AgentHeaderProps) {
  return (
    <header className="agent-header--light flex shrink-0 items-center gap-2.5 px-3 py-2.5 sm:px-4 sm:py-3">
      <div className="relative shrink-0">
        <AgentIALogo size={isPageVariant ? 40 : 36} variant="rounded" priority={isPageVariant} tone="light" />
        {pendingBadge && (
          <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-white" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-[var(--agent-header-text)]">Agent IA BotoSchool</p>
        <p className="truncate text-[11px] text-[var(--agent-header-muted)]">
          {PORTAL_LABEL[portal]}
          {contextBadge ? ` · ${contextBadge}` : ""}
          {ready && (
            <span className="ml-1 inline-flex items-center gap-1 font-medium text-emerald-600">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden />
              Prêt
            </span>
          )}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {modelHint && (
          <span className="mr-1 hidden rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 ring-1 ring-amber-200 sm:inline">
            Hors modèle local
          </span>
        )}
        {onToggleBook && (
          <AgentIconButton
            tone="light"
            icon={BookOpen}
            label={bookOpen ? "Fermer le livre des prompts" : "Prompts disponibles"}
            onClick={onToggleBook}
            active={bookOpen}
          />
        )}
        {speechSynthesisSupported && (
          <AgentIconButton
            tone="light"
            icon={voiceEnabled ? Volume2 : VolumeX}
            label={voiceEnabled ? "Désactiver la voix" : "Activer la voix"}
            onClick={onToggleVoice}
            active={voiceEnabled}
          />
        )}
        {!isPageVariant && onClose && (
          <AgentIconButton tone="light" icon={X} label="Fermer l'agent" onClick={onClose} />
        )}
      </div>
    </header>
  )
}
