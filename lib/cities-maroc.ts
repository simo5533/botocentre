/**
 * Liste des villes du Maroc (compatibilité).
 * Pour la localisation multi-pays, utiliser lib/cities-by-country.ts.
 */

export { VILLES_MAROC } from "./cities-by-country"
export type VilleMaroc = (typeof import("./cities-by-country").VILLES_MAROC)[number]
