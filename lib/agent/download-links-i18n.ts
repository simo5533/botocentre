import type { AgentLocale } from "./types"

export function downloadLinksIntro(locale: AgentLocale, hasLinks: boolean): string | undefined {
  if (!hasLinks) return undefined
  switch (locale) {
    case "ar":
      return "إليك روابط PDF المباشرة (جميع الأقسام / الوثائق المعنية) :"
    case "darija":
      return "Ha homa les liens PDF (kolchi / les classes li 3andhom) :"
    case "en":
      return "Here are the direct PDF links (all relevant classes / documents):"
    default:
      return "Voici les liens PDF directs (toutes les classes / documents concernés) :"
  }
}

export function downloadLinksSectionTitle(locale: AgentLocale): string {
  switch (locale) {
    case "ar":
      return "**روابط التحميل :**"
    case "en":
      return "**Download links:**"
    default:
      return "**Liens de téléchargement :**"
  }
}

export function downloadLinksPendingTitle(locale: AgentLocale): string {
  switch (locale) {
    case "ar":
      return "**غير متاح حاليا :**"
    case "en":
      return "**Unavailable for now:**"
    default:
      return "**Indisponible pour le moment :**"
  }
}

export function downloadLinksAuthNote(locale: AgentLocale): string {
  switch (locale) {
    case "ar":
      return "(افتح الرابط في المتصفح للتحميل — تسجيل الدخول مطلوب.)"
    case "en":
      return "(Open the link in your browser to download — login required.)"
    default:
      return "(Ouvrez le lien dans le navigateur pour télécharger — connexion requise.)"
  }
}

export function downloadLinksEmpty(locale: AgentLocale): string {
  switch (locale) {
    case "ar":
      return "لا توجد روابط تحميل متاحة حاليا."
    case "en":
      return "No download links available at the moment."
    default:
      return "Aucun lien de téléchargement disponible pour le moment."
  }
}
