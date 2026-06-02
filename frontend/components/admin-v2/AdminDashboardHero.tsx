"use client"

import { Sparkles } from "lucide-react"

/** En-tête hero — maquette Tableau de bord IA */
export function AdminDashboardHero() {
  return (
    <header className="admin-dashboard-hero relative">
      <img
        src="/portal-feather-bg.png"
        alt=""
        className="admin-dashboard-hero-feather pointer-events-none"
        aria-hidden
        decoding="async"
      />
      <div className="relative z-10">
        <p className="admin-dashboard-badge">
          <Sparkles className="h-3.5 w-3.5 text-blue-500" aria-hidden />
          Intelligent • Sécurisé • Performant
        </p>
        <h1 className="admin-dashboard-title">
          Tableau de bord <span className="text-blue-600">IA</span>
        </h1>
        <p className="admin-dashboard-subtitle">
          Résumé intelligent de votre établissement
        </p>
      </div>
    </header>
  )
}
