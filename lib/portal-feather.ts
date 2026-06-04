/** Assets et classes plume par type de carte (image + taille dédiées) */

export const PORTAL_FEATHER_IMAGES = {
  kpiBlue: "/images/plume-card-kpi-blue.png",
  kpiPurple: "/images/plume-card-kpi-purple.png",
  kpiOrange: "/images/plume-card-kpi-orange.png",
  ai: "/images/plume-card-ai.png",
  serviceBlue: "/images/plume-card-service-blue.png",
  serviceAmber: "/images/plume-card-service-amber.png",
  serviceRose: "/images/plume-card-service-rose.png",
  serviceViolet: "/images/plume-card-service-violet.png",
  serviceEmerald: "/images/plume-card-service-emerald.png",
  sidebar: "/images/plume-sidebar-vertical.png",
} as const

export type KpiFeatherVariant = "blue" | "purple" | "orange"

export const KPI_FEATHER_CLASS: Record<KpiFeatherVariant, string> = {
  blue: "portal-feather-card-kpi-blue",
  purple: "portal-feather-card-kpi-purple",
  orange: "portal-feather-card-kpi-orange",
}

export type ServiceFeatherTone = "blue" | "amber" | "rose" | "violet" | "emerald"

export const SERVICE_FEATHER_CLASS: Record<ServiceFeatherTone, string> = {
  blue: "portal-feather-card-service-blue",
  amber: "portal-feather-card-service-amber",
  rose: "portal-feather-card-service-rose",
  violet: "portal-feather-card-service-violet",
  emerald: "portal-feather-card-service-emerald",
}
