"use client"

import type { KPICardVariant } from "@/frontend/components/admin-v2/KPICard"

const CARD_DECOR: Record<KPICardVariant, string> = {
  blue: "/admin-card-decor-students.png",
  purple: "/admin-card-decor-attestations.png",
  orange: "/admin-card-decor-pending.png",
}

/** Arrière-plans cartes KPI — extraits de la maquette (identique) */
export function KPICardDecor({ variant }: { variant: KPICardVariant }) {
  return (
    <div className="admin-kpi-decor pointer-events-none absolute inset-0 overflow-hidden rounded-3xl" aria-hidden>
      <img
        src={CARD_DECOR[variant]}
        alt=""
        className="admin-kpi-decor-photo"
        decoding="async"
      />
      <div className="admin-kpi-decor-wash" />
    </div>
  )
}

/** Plume maquette derrière le titre */
export function AdminDashboardTitleDecor() {
  return (
    <div className="admin-dashboard-title-decor pointer-events-none absolute inset-0 overflow-visible" aria-hidden>
      <img
        src="/admin-feather-hero.png"
        alt=""
        className="admin-dashboard-hero-feather"
        decoding="async"
      />
    </div>
  )
}

/** Fond ciel + plume page dashboard (maquette) */
export function AdminDashboardPageBg() {
  return (
    <div className="admin-dashboard-page-bg pointer-events-none fixed inset-0 z-[1]" aria-hidden>
      <img src="/admin-page-sky-gradient.png" alt="" className="admin-page-sky-img" decoding="async" />
      <img src="/admin-feather-hero.png" alt="" className="admin-page-feather-img" decoding="async" />
    </div>
  )
}
