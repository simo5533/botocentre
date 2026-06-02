"use client"

import type { KPICardVariant } from "@/frontend/components/admin-v2/KPICard"

/** Décor intérieur des cartes — plume / constellation / vagues (sans images découpées) */
export function KPICardDecor({ variant }: { variant: KPICardVariant }) {
  return (
    <div
      className="admin-kpi-decor pointer-events-none absolute inset-0 overflow-hidden rounded-3xl"
      aria-hidden
    >
      {variant === "blue" && <div className="admin-kpi-card-feather" />}
      {variant === "purple" && (
        <img
          src="/admin-kpi-constellation.svg"
          alt=""
          className="admin-kpi-card-constellation"
          decoding="async"
        />
      )}
      {variant === "orange" && (
        <img
          src="/admin-kpi-orange-waves.svg"
          alt=""
          className="admin-kpi-card-waves"
          decoding="async"
        />
      )}
    </div>
  )
}
