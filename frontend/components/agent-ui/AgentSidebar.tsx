"use client"

import {
  Calendar,
  CreditCard,
  FileText,
  Languages,
  Mic,
  Search,
  Shield,
  Users,
  Zap,
} from "lucide-react"
import { AgentIALogo } from "@/frontend/components/ai-companion/AgentIALogo"
import type { AICompanionPortal } from "./types"
import { cn } from "@/lib/utils"

const CAPABILITY_ROWS = [
  { icon: Zap, label: "Actions administratives" },
  { icon: FileText, label: "Documents & PDF" },
  { icon: Search, label: "Recherche & listes" },
  { icon: Languages, label: "FR · EN · AR" },
] as const

type AgentSidebarProps = {
  portal: AICompanionPortal
  className?: string
  mobileOnly?: boolean
}

export function AgentSidebar({ portal, className, mobileOnly }: AgentSidebarProps) {
  if (portal !== "admin") return null

  return (
    <aside
      className={cn(
        mobileOnly ? "agent-sidebar--mobile-only" : "agent-sidebar--desktop-only hidden lg:block",
        "w-full shrink-0 lg:w-[280px]",
        className,
      )}
    >
      <div className="rounded-[var(--agent-radius-lg)] border border-[var(--agent-border)] bg-[var(--agent-surface)] p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <AgentIALogo size={48} variant="circle" priority />
          <div>
            <p className="text-sm font-semibold text-[var(--agent-text)]">Agent IA</p>
            <p className="text-xs text-[var(--agent-muted)]">Copilote administratif</p>
            <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[var(--agent-success)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--agent-success)]" aria-hidden />
              Prêt
            </p>
          </div>
        </div>

        <ul className="mt-4 space-y-1">
          {CAPABILITY_ROWS.map(({ icon: Icon, label }) => (
            <li
              key={label}
              className="flex items-center gap-2 rounded-[var(--agent-radius-sm)] px-2 py-1.5 text-xs text-[var(--agent-text-secondary,var(--agent-muted))]"
            >
              <Icon className="h-3.5 w-3.5 shrink-0 text-[var(--agent-primary)]" strokeWidth={1.75} aria-hidden />
              {label}
            </li>
          ))}
        </ul>

        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[var(--agent-border)] pt-3">
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--agent-primary-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--agent-primary)]">
            <Shield className="h-3 w-3" aria-hidden />
            Permissions
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--agent-surface-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--agent-muted)]">
            <Mic className="h-3 w-3" aria-hidden />
            Voix
          </span>
        </div>
      </div>
    </aside>
  )
}

export type EmptyAction = {
  id: string
  icon: typeof Users
  title: string
  subtitle: string
  prompt: string
}

export const ADMIN_EMPTY_ACTIONS: EmptyAction[] = [
  {
    id: "students",
    icon: Users,
    title: "Élèves",
    subtitle: "Ajouter ou rechercher",
    prompt: "liste élèves",
  },
  {
    id: "payments",
    icon: CreditCard,
    title: "Paiements",
    subtitle: "Afficher les impayés",
    prompt: "impayés",
  },
  {
    id: "schedule",
    icon: Calendar,
    title: "Emploi du temps",
    subtitle: "Générer ou télécharger",
    prompt: "génère emploi du temps groupe #25",
  },
  {
    id: "docs",
    icon: FileText,
    title: "Documents",
    subtitle: "Bulletins & attestations",
    prompt: "télécharger emploi du temps 2ème année collège",
  },
]
