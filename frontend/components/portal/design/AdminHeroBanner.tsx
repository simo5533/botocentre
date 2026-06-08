"use client"

import { Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"
import { PortalDashboardBookDeco } from "./PortalDashboardBookDeco"

type AdminHeroBannerProps = {
  className?: string
  onAnalyze?: () => void
  showAnalyzeButton?: boolean
  title?: string
  subtitle?: string
  badge?: string
  variant?: "admin" | "student"
}

/** Bannière bleue « Tableau de bord IA » — design historique (hors cards KPI) */
export function AdminHeroBanner({
  className,
  onAnalyze,
  showAnalyzeButton = true,
  title = "Tableau de bord IA",
  subtitle = "Pilotez votre établissement avec une vision claire et intelligente.",
  badge = "Intelligent • Sécurisé • Performant",
  variant = "admin",
}: AdminHeroBannerProps) {
  const isAdmin = variant === "admin"

  return (
    <header
      className={cn(
        "admin-hero-banner portal-feather-card-no-feather",
        !isAdmin && "admin-hero-banner-student",
        className,
      )}
    >
      <PortalDashboardBookDeco variant={isAdmin ? "hero-dark" : "hero-light"} />
      <div className="admin-hero-banner-content">
        <p className="admin-hero-badge">
          <Sparkles className="h-3.5 w-3.5 text-[#F5B63B]" aria-hidden />
          {badge}
        </p>
        <h1 className="admin-hero-title">{title}</h1>
        <p className="admin-hero-subtitle">{subtitle}</p>
        {isAdmin && (
          <p className="admin-hero-desc hidden md:block">
            Suivez vos indicateurs clés, analysez les demandes et pilotez votre école avec une vision
            claire.
          </p>
        )}
        {showAnalyzeButton && onAnalyze && (
          <button type="button" onClick={onAnalyze} className="admin-hero-cta md:hidden">
            <Sparkles className="h-4 w-4" />
            Analyser avec l&apos;IA
          </button>
        )}
      </div>
      {showAnalyzeButton && onAnalyze && (
        <button type="button" onClick={onAnalyze} className="admin-hero-cta hidden md:inline-flex">
          <Sparkles className="h-4 w-4" />
          Analyser avec l&apos;IA
        </button>
      )}
    </header>
  )
}
