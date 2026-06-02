"use client"

import type { KPICardVariant } from "@/frontend/components/admin-v2/KPICard"

const BOKEH = [
  { top: "18%", right: "28%", size: 5 },
  { top: "55%", right: "42%", size: 4 },
  { top: "72%", right: "18%", size: 6 },
] as const

/** Arrière-plans cartes KPI — maquette Tableau de bord IA */
export function KPICardDecor({ variant }: { variant: KPICardVariant }) {
  if (variant === "blue") {
    return (
      <div className="admin-kpi-decor pointer-events-none absolute inset-0 overflow-hidden rounded-3xl" aria-hidden>
        {BOKEH.map((dot, i) => (
          <span
            key={i}
            className="admin-bokeh-dot absolute"
            style={{
              top: dot.top,
              right: dot.right,
              width: dot.size,
              height: dot.size,
              animationDelay: `${i * 0.35}s`,
            }}
          />
        ))}
        <img
          src="/portal-feather-bg.png"
          alt=""
          className="admin-kpi-feather-photo"
          decoding="async"
        />
      </div>
    )
  }

  if (variant === "purple") {
    return (
      <div className="admin-kpi-decor pointer-events-none absolute inset-0 overflow-hidden rounded-3xl" aria-hidden>
        <div className="admin-kpi-purple-glow" />
        <img
          src="/admin-kpi-constellation.svg"
          alt=""
          className="admin-kpi-constellation-photo"
          decoding="async"
        />
      </div>
    )
  }

  return (
    <div className="admin-kpi-decor pointer-events-none absolute inset-0 overflow-hidden rounded-3xl" aria-hidden>
      <div className="admin-kpi-orange-glow" />
      <img
        src="/admin-kpi-orange-waves.svg"
        alt=""
        className="admin-kpi-orange-waves-photo"
        decoding="async"
      />
    </div>
  )
}

/** Plume + particules derrière le titre du dashboard */
export function AdminDashboardTitleDecor() {
  return (
    <div className="admin-dashboard-title-decor pointer-events-none absolute inset-0 overflow-visible" aria-hidden>
      <span className="admin-bokeh-dot absolute right-[8%] top-0 h-2 w-2" />
      <span className="admin-bokeh-dot absolute right-[22%] top-[28%] h-1.5 w-1.5 opacity-60" />
      <span className="admin-bokeh-dot absolute right-[4%] top-[45%] h-2.5 w-2.5 opacity-50" />
      <img
        src="/portal-feather-bg.png"
        alt=""
        className="admin-dashboard-hero-feather"
        decoding="async"
      />
    </div>
  )
}
