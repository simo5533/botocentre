"use client"

import type { KPICardVariant } from "@/frontend/components/admin-v2/KPICard"

/**
 * Décor léger dans les cartes (sans images découpées — évite les artefacts visuels).
 */
export function KPICardDecor({ variant }: { variant: KPICardVariant }) {
  return (
    <div
      className={`admin-kpi-decor admin-kpi-decor-${variant} pointer-events-none absolute inset-0 overflow-hidden rounded-3xl`}
      aria-hidden
    />
  )
}
