"use client"

import { Sparkles } from "lucide-react"
import { PortalCardFeatherPanel } from "@/frontend/components/portal/design/PortalCardFeatherPanel"
import { cn } from "@/lib/utils"

type AdminHeroBannerProps = {
  className?: string
  onAnalyze?: () => void
  showAnalyzeButton?: boolean
}

/** Bannière tableau de bord — même layout horizontal + plume que les cards KPI */
export function AdminHeroBanner({
  className,
  onAnalyze,
  showAnalyzeButton = true,
}: AdminHeroBannerProps) {
  return (
    <header
      className={cn(
        "portal-feather-card portal-card-split-layout admin-hero-banner admin-hero-card-split admin-kpi-card-blue",
        className,
      )}
    >
      <div className="admin-kpi-card-body admin-hero-card-body">
        <span className="admin-kpi-stripe bg-blue-600" aria-hidden />

        <div className="admin-kpi-icon-box bg-blue-50">
          <Sparkles className="h-6 w-6 text-blue-600" strokeWidth={2} aria-hidden />
        </div>

        <div className="min-w-0 flex-1">
          <p className="admin-hero-badge-light">
            <Sparkles className="h-3.5 w-3.5 text-[#F5B63B]" aria-hidden />
            Intelligent • Sécurisé • Performant
          </p>
          <h1 className="portal-feather-card-title mt-1 text-xl font-bold leading-tight sm:text-2xl lg:text-[1.75rem]">
            Tableau de bord IA
          </h1>
          <p className="admin-hero-subtitle-light">
            Pilotez votre établissement avec une vision claire et intelligente.
          </p>
          <p className="admin-hero-desc-light">
            Suivez vos indicateurs clés, analysez les demandes et pilotez votre école avec une vision
            claire.
          </p>
        </div>
      </div>

      {showAnalyzeButton && onAnalyze ? (
        <PortalCardFeatherPanel tone="ai" size="ai">
          <button
            type="button"
            onClick={onAnalyze}
            className="admin-hero-cta-btn arrow-button"
          >
            <Sparkles className="h-4 w-4" />
            <span>Analyser avec l&apos;IA</span>
          </button>
        </PortalCardFeatherPanel>
      ) : null}
    </header>
  )
}
