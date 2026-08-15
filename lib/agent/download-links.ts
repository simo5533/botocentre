/** Liens de téléchargement exposés par l’agent IA. */

export type DownloadLinkItem = {
  label: string
  url: string
  available: boolean
  note?: string
}

export type DownloadDocumentKind = "bulletin" | "attestation" | "emploi" | "student_pdf" | "payment_pdf" | "all"

export function detectDownloadDocumentKind(message: string): DownloadDocumentKind | null {
  const t = message.toLowerCase()
  const wantsDownload =
    /\b(t[ée]l[ée]charger|t[ée]l[ée]chargement|download|lien|export|pdf|r[ée]cup[ée]rer)\b/i.test(t)

  if (!wantsDownload && /\b(o[uù]|comment|acc[èe]der|voir|consulter)\b/i.test(t)) {
    return null
  }

  if (!wantsDownload && !/\b(bulletin|attestation|emploi|edt|relev[ée])\b/i.test(t)) return null

  if (/\b(bulletin|relev[ée]|notes?\s*pdf)\b/i.test(t)) return "bulletin"
  if (/\b(attestation|certificat)\b/i.test(t)) return "attestation"
  if (/\b(emploi du temps|edt|planning|horaire)\b/i.test(t)) return "emploi"
  if (/\b(fiche|dossier)\s*(élève|eleve|student)\b/i.test(t)) return "student_pdf"
  if (/\b(paiement|tr[ée]sorerie)\b/i.test(t) && wantsDownload) return "payment_pdf"
  if (wantsDownload) return "all"
  return null
}

export function formatDownloadLinksForUser(links: DownloadLinkItem[], intro?: string): string {
  const available = links.filter((l) => l.available)
  const pending = links.filter((l) => !l.available)

  if (available.length === 0 && pending.length === 0) {
    return intro || "Aucun lien de téléchargement disponible pour le moment."
  }

  const lines: string[] = []
  if (intro) lines.push(intro)
  if (available.length > 0) {
    lines.push("**Liens de téléchargement :**")
    for (const l of available) {
      lines.push(`• [${l.label}](${l.url})${l.note ? ` — ${l.note}` : ""}`)
    }
  }
  if (pending.length > 0) {
    lines.push("")
    lines.push("**Indisponible pour le moment :**")
    for (const l of pending) {
      lines.push(`• ${l.label}${l.note ? ` — ${l.note}` : ""}`)
    }
  }
  return lines.join("\n")
}
