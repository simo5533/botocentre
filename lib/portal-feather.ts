/** Plume horizontale officielle (couvre toute la card) */
export const PORTAL_PLUME_CARD_HERO_SRC = "/images/plume-card-hero.png"

export type KpiFeatherVariant = "blue" | "purple" | "orange" | "green"

/** Bandeau droit coloré + plume verticale (maquette horizontale) */
export const KPI_FEATHER_PANEL_CLASS: Record<KpiFeatherVariant | "ai", string> = {
  blue: "portal-card-feather-panel-blue",
  purple: "portal-card-feather-panel-purple",
  orange: "portal-card-feather-panel-orange",
  green: "portal-card-feather-panel-emerald",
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

export const AI_FEATHER_PANEL_CLASS = KPI_FEATHER_PANEL_CLASS.ai

/** @deprecated Utiliser KPI_FEATHER_PANEL_CLASS */
export const KPI_FEATHER_CLASS = KPI_FEATHER_PANEL_CLASS

/** @deprecated Utiliser SERVICE_FEATHER_PANEL_CLASS */
export const SERVICE_FEATHER_CLASS = SERVICE_FEATHER_PANEL_CLASS

export type PortalCardFeatherTone = KpiFeatherVariant | "ai" | ServiceFeatherTone
