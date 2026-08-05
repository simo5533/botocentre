"use client"

import { Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"

type AdminHeroBannerProps = {
  className?: string
  onAnalyze?: () => void
  showAnalyzeButton?: boolean
}

/** Bannière bleue « Tableau de bord IA » — design historique (hors cards KPI) */
export function AdminHeroBanner({
  className,
  onAnalyze,
  showAnalyzeButton = true,
}: AdminHeroBannerProps) {
  return (
    <header
      data-visual-lock="banner"
      className={cn("admin-hero-banner portal-feather-card-no-feather", className)}
    >
      <div className="admin-hero-banner-content">
        <p className="admin-hero-badge">
          <Sparkles className="h-3.5 w-3.5 text-[#F5B63B]" aria-hidden />
          Intelligent • Sécurisé • Performant
        </p>
        <h1 className="admin-hero-title bs-sheen-text">Tableau de bord IA</h1>
        <p className="admin-hero-subtitle">
          Pilotez votre établissement avec une vision claire et intelligente.
        </p>
        <p className="admin-hero-desc">
          Suivez vos indicateurs clés, analysez les demandes et pilotez votre école avec une vision
          claire.
        </p>
        {showAnalyzeButton && onAnalyze && (
          <button type="button" onClick={onAnalyze} className="admin-hero-cta bs-shine bs-press md:hidden">
            <Sparkles className="h-4 w-4" />
            Analyser avec l&apos;IA
          </button>
        )}
      </div>
      {showAnalyzeButton && onAnalyze && (
        <button type="button" onClick={onAnalyze} className="admin-hero-cta bs-shine bs-press hidden md:inline-flex">
          <Sparkles className="h-4 w-4" />
          Analyser avec l&apos;IA
        </button>
      )}
    </header>
  )
}
