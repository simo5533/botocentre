"use client"

import { motion } from "framer-motion"
import {
  Download,
  Languages,
  Mic,
  Shield,
  Zap,
} from "lucide-react"
import { PageHeader } from "@/frontend/components/admin-ui"
import { AgentIALogo } from "@/frontend/components/ai-companion/AgentIALogo"
import { AICompanion } from "@/frontend/components/ai-companion/AICompanion"
import { cn } from "@/lib/utils"

const CAPABILITIES = [
  {
    icon: Zap,
    title: "Actions rapides",
    text: "Élèves, absences, paiements, inscriptions, classes — par mots-clés, sans formulaire.",
    color: "from-[#1D6FFF]/12 to-[#1D6FFF]/04 text-[#1D6FFF]",
  },
  {
    icon: Download,
    title: "PDF directs",
    text: "Bulletins, emplois du temps, attestations, fiches — liens téléchargeables pour toutes les classes.",
    color: "from-violet-500/12 to-violet-500/04 text-violet-700",
  },
  {
    icon: Languages,
    title: "Français · English · العربية",
    text: "Écrivez dans la langue de votre choix. L’agent détecte et répond dans la même langue.",
    color: "from-emerald-500/12 to-emerald-500/04 text-emerald-700",
  },
  {
    icon: Mic,
    title: "Voix",
    text: "Dictez votre demande au micro ou écoutez la réponse à voix haute.",
    color: "from-amber-500/12 to-amber-500/04 text-amber-800",
  },
] as const

const EXAMPLE_PROMPTS = [
  "télécharger emploi du temps 2ème année collège",
  "Afficher les impayés",
  "liste élèves",
  "download schedule",
  "اعرض الأقسام",
] as const

export function AdminAgentWorkspace() {
  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <span className="inline-flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-white ring-1 ring-[#1D6FFF]/15">
              <AgentIALogo size={40} priority />
            </span>
            Agent IA
          </span>
        }
        subtitle="Assistant opérationnel BotoSchool — exécute des actions admin, génère des liens PDF et répond en français, anglais ou arabe."
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
        <aside className="space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="portal-feather-card portal-feather-card-no-feather overflow-hidden rounded-2xl border border-[#1D6FFF]/10 bg-gradient-to-br from-[#F5F9FF] via-white to-[#EEF4FF] p-5"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white shadow-[0_8px_24px_rgba(29,111,255,0.2)] ring-1 ring-[#1D6FFF]/15">
                <AgentIALogo size={52} priority />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#0B1F44]">Copilote intelligent</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Mode mots-clés prioritaire : fonctionne même si le modèle local (Ollama) est hors ligne.
                </p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-medium text-[#0B1F44] ring-1 ring-[#1D6FFF]/15">
                <Shield className="h-3 w-3 text-[#1D6FFF]" />
                Permissions serveur
              </span>
              <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-medium text-[#0B1F44] ring-1 ring-[#1D6FFF]/15">
                Confirmations sécurisées
              </span>
            </div>
          </motion.div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
            {CAPABILITIES.map((cap, index) => {
              const Icon = cap.icon
              return (
                <motion.div
                  key={cap.title}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, delay: index * 0.05 }}
                  className="admin-data-card rounded-xl border border-slate-100/90 bg-white p-4"
                >
                  <div
                    className={cn(
                      "mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br",
                      cap.color,
                    )}
                  >
                    <Icon className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                  <p className="text-sm font-semibold text-[#0B1F44]">{cap.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{cap.text}</p>
                </motion.div>
              )
            })}
          </div>

          <div className="admin-data-card rounded-xl border border-dashed border-[#1D6FFF]/20 bg-[#F5F9FF]/50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#1D6FFF]">Exemples</p>
            <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
              {EXAMPLE_PROMPTS.map((prompt) => (
                <li key={prompt} className="flex gap-2">
                  <span className="text-[#1D6FFF]">•</span>
                  <span>{prompt}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.08 }}
          className="min-h-[min(720px,calc(100dvh-14rem))]"
        >
          <AICompanion
            portal="admin"
            variant="page"
            pageContext={{ pageModule: "agent", contextLabel: "Agent IA" }}
          />
        </motion.section>
      </div>
    </div>
  )
}
