/** Catégories de publication Orientation & Concours */
export const ORIENTATION_CATEGORIES = [
  { value: "CONCOURS", label: "Concours" },
  { value: "EXAMEN", label: "Examen" },
  { value: "ORIENTATION_SCOLAIRE", label: "Orientation scolaire" },
  { value: "INSCRIPTION", label: "Inscription" },
  { value: "REUNION_INFO", label: "Réunion d'information" },
  { value: "DOCUMENT", label: "Document administratif" },
  { value: "ANNONCE", label: "Annonce importante" },
  { value: "RESULTAT", label: "Résultat" },
] as const

export type OrientationCategory = (typeof ORIENTATION_CATEGORIES)[number]["value"]

export const ORIENTATION_STATUSES = [
  { value: "DRAFT", label: "Brouillon" },
  { value: "PUBLISHED", label: "Publié" },
  { value: "ARCHIVED", label: "Archivé" },
] as const

export type OrientationStatus = (typeof ORIENTATION_STATUSES)[number]["value"]

export const MEETING_WITH_OPTIONS = [
  { value: "ADMIN", label: "Administration" },
  { value: "CONSEILLER", label: "Conseiller pédagogique" },
  { value: "PROF_PRINCIPAL", label: "Professeur principal" },
] as const

export const MEETING_STATUSES = [
  { value: "PENDING", label: "En attente" },
  { value: "ACCEPTED", label: "Acceptée" },
  { value: "REJECTED", label: "Refusée" },
  { value: "COMPLETED", label: "Terminée" },
] as const

export const HELP_TYPES = [
  { value: "WRITTEN_EXPLANATION", label: "Explication écrite" },
  { value: "MEETING", label: "Réunion" },
  { value: "INFORM_PARENTS", label: "Informer mes parents" },
] as const

export const COMPREHENSION_ANSWERS = [
  { value: "OUI", label: "Oui" },
  { value: "NON", label: "Non" },
  { value: "BESOIN_AIDE", label: "J'ai besoin d'aide" },
] as const

/** Couleurs Tailwind par catégorie (badge) */
export const CATEGORY_COLORS: Record<OrientationCategory, string> = {
  CONCOURS: "bg-violet-100 text-violet-800 border-violet-200",
  EXAMEN: "bg-red-100 text-red-800 border-red-200",
  ORIENTATION_SCOLAIRE: "bg-blue-100 text-blue-800 border-blue-200",
  INSCRIPTION: "bg-amber-100 text-amber-800 border-amber-200",
  REUNION_INFO: "bg-emerald-100 text-emerald-800 border-emerald-200",
  DOCUMENT: "bg-slate-100 text-slate-800 border-slate-200",
  ANNONCE: "bg-orange-100 text-orange-800 border-orange-200",
  RESULTAT: "bg-teal-100 text-teal-800 border-teal-200",
}

export function categoryLabel(value: string): string {
  return ORIENTATION_CATEGORIES.find((c) => c.value === value)?.label ?? value
}

export function statusLabel(value: string): string {
  return ORIENTATION_STATUSES.find((s) => s.value === value)?.label ?? value
}
