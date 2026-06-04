/** Plume horizontale style FAQ / landing (toutes les cards portail) */
export const PORTAL_FEATHER_HORIZONTAL_SRC = "/images/plume-card-horizontal.png"

export type KpiFeatherVariant = "blue" | "purple" | "orange"

/** Modificateur taille / teinte légère de la plume sur la card */
export const KPI_FEATHER_CLASS: Record<KpiFeatherVariant, string> = {
  blue: "portal-feather-card-tone-blue",
  purple: "portal-feather-card-tone-purple",
  orange: "portal-feather-card-tone-orange",
}

export type ServiceFeatherTone = "blue" | "amber" | "rose" | "violet" | "emerald"

export const SERVICE_FEATHER_CLASS: Record<ServiceFeatherTone, string> = {
  blue: "portal-feather-card-tone-blue",
  amber: "portal-feather-card-tone-amber",
  rose: "portal-feather-card-tone-rose",
  violet: "portal-feather-card-tone-violet",
  emerald: "portal-feather-card-tone-emerald",
}

export const AI_FEATHER_CLASS = "portal-feather-card-tone-ai"

export type PortalCardFeatherTone = KpiFeatherVariant | "ai" | ServiceFeatherTone
