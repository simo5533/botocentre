/** Plume verticale (bandeau droit des cards horizontales) */
export const PORTAL_FEATHER_VERTICAL_SRC = "/images/plume-sidebar-vertical.png"

export type KpiFeatherVariant = "blue" | "purple" | "orange"

/** Bandeau coloré à droite — KPI */
export const KPI_FEATHER_PANEL_CLASS: Record<KpiFeatherVariant | "ai", string> = {
  blue: "portal-card-feather-panel-blue",
  purple: "portal-card-feather-panel-purple",
  orange: "portal-card-feather-panel-orange",
  ai: "portal-card-feather-panel-ai-tone",
}

export type ServiceFeatherTone = "blue" | "amber" | "rose" | "violet" | "emerald"

export const SERVICE_FEATHER_PANEL_CLASS: Record<ServiceFeatherTone, string> = {
  blue: "portal-card-feather-panel-blue",
  amber: "portal-card-feather-panel-amber",
  rose: "portal-card-feather-panel-rose",
  violet: "portal-card-feather-panel-violet",
  emerald: "portal-card-feather-panel-emerald",
}

/** @deprecated Utiliser KPI_FEATHER_PANEL_CLASS + PortalCardFeatherPanel */
export const KPI_FEATHER_CLASS: Record<KpiFeatherVariant, string> = {
  blue: "portal-feather-card-kpi-blue",
  purple: "portal-feather-card-kpi-purple",
  orange: "portal-feather-card-kpi-orange",
}

/** @deprecated Utiliser SERVICE_FEATHER_PANEL_CLASS */
export const SERVICE_FEATHER_CLASS: Record<ServiceFeatherTone, string> = {
  blue: "portal-feather-card-service-blue",
  amber: "portal-feather-card-service-amber",
  rose: "portal-feather-card-service-rose",
  violet: "portal-feather-card-service-violet",
  emerald: "portal-feather-card-service-emerald",
}
