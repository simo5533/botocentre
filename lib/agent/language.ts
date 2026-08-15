import type { AgentLocale } from "./types"

/**
 * Détection heuristique de langue (fr / ar / darija / en).
 * Pas de fournisseur externe.
 */
export function detectLocale(message: string, hint?: AgentLocale): AgentLocale {
  if (hint) return hint
  const text = message.trim()
  if (!text) return "fr"

  const arabicChars = (text.match(/[\u0600-\u06FF]/g) || []).length
  const latin = text.replace(/[^\p{L}]/gu, "")
  const ratioAr = latin.length ? arabicChars / Math.max(latin.length, 1) : arabicChars > 0 ? 1 : 0

  if (ratioAr > 0.35 || arabicChars >= 4) {
    // Indices darija fréquents (arabe ou latin)
    const darijaHints =
      /wach|bghit|zid|3nd|ghir|bzaf|fin|kifash|smiyt|tilmid|ghayb|sjl|سجل|زيد|بغيت|واش|فين|تلميذ/i
    if (darijaHints.test(text)) return "darija"
    return "ar"
  }

  const lower = text.toLowerCase()
  const enHints =
    /\b(show|list|create|add|mark|absent|grade|schedule|payment|students|class|please|how many|download|unpaid|display|give)\b/i
  const frHints =
    /\b(montre|affiche|créer|crée|élève|classe|paiement|absence|inscription|combien|aujourd|donne|télécharg)\b/i
  const darijaLatin =
    /\b(zid|wach|bghit|smiyt|tilmid|ghayb|sjl|classe|note)\b/i

  if (darijaLatin.test(lower) && !frHints.test(lower)) return "darija"
  if (enHints.test(lower) && !frHints.test(lower)) return "en"
  return "fr"
}

export function localeLabel(locale: AgentLocale): string {
  switch (locale) {
    case "ar":
      return "العربية"
    case "darija":
      return "الدارجة"
    case "en":
      return "English"
    default:
      return "Français"
  }
}
