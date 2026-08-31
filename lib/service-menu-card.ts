/**
 * Accents pastel pour ServiceMenuCard — déduits du libellé / id du service.
 */

import type { ServiceMenuCardColor } from "@/frontend/components/portal/ServiceMenuCard"

const RULES: Array<{ test: RegExp; color: ServiceMenuCardColor }> = [
  { test: /agent|assistant ia|bot\b/i, color: "purple" },
  { test: /rapport|compte.?rendu/i, color: "purple" },
  { test: /retard/i, color: "orange" },
  { test: /note|bulletin|moyenne|grade/i, color: "orange" },
  { test: /emploi|calendrier|edt|horaire|agenda/i, color: "green" },
  { test: /absence/i, color: "blue" },
  { test: /devoir|document|attestation|inscription|knowledge|kb/i, color: "purple" },
  { test: /message|communication|support|classe/i, color: "pink" },
  { test: /orientation|concours|compass/i, color: "cyan" },
  { test: /galerie|photo|image/i, color: "cyan" },
  { test: /transport|bus/i, color: "blue" },
  { test: /biblioth|livre|objet/i, color: "lavender" },
  { test: /cantine|paiement|trésor|finance/i, color: "orange" },
  { test: /tableau de bord|dashboard|overview/i, color: "blue" },
  { test: /personnel|paramètre|audit|archive|décision|massar/i, color: "slate" },
  { test: /association|parent/i, color: "pink" },
]

/** Choisit une couleur d’accent selon le libellé ou l’identifiant du service. */
export function resolveServiceMenuColor(
  labelOrId: string,
  fallback: ServiceMenuCardColor = "blue",
): ServiceMenuCardColor {
  for (const rule of RULES) {
    if (rule.test.test(labelOrId)) return rule.color
  }
  return fallback
}
