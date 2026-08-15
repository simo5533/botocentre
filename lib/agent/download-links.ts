/** Liens de téléchargement exposés par l’agent IA. */

import { isDirectDownloadPath, toAbsoluteAppUrl } from "@/lib/app-base-url"

export type DownloadLinkItem = {
  label: string
  url: string
  available: boolean
  note?: string
  /** Lien API qui déclenche un fichier (PDF, etc.) */
  directFile?: boolean
}

export type DownloadDocumentKind =
  | "bulletin"
  | "attestation"
  | "emploi"
  | "student_pdf"
  | "payment_pdf"
  | "archive_pdf"
  | "all"

export function detectDownloadDocumentKind(message: string): DownloadDocumentKind | null {
  const t = message.toLowerCase()
  const wantsDownload =
    /\b(t[ée]l[ée]charger|t[ée]l[ée]chargement|download|lien|export|pdf|r[ée]cup[ée]rer|fichier)\b/i.test(
      t,
    )

  if (!wantsDownload && /\b(o[uù]|comment|acc[èe]der|voir|consulter)\b/i.test(t)) {
    return null
  }

  if (
    !wantsDownload &&
    !/\b(bulletin|attestation|emploi|edt|relev[ée]|document|archive|fiche|paiement|tr[ée]sorerie)\b/i.test(
      t,
    )
  ) {
    return null
  }

  if (/\b(bulletin|relev[ée]|notes?\s*pdf)\b/i.test(t)) return "bulletin"
  if (/\b(attestation|certificat)\b/i.test(t)) return "attestation"
  if (/\b(emploi\s*(?:du\s*)?temps|edt|planning|horaire)\b/i.test(t)) return "emploi"
  if (/\b(archive|archives|promotion pass[ée]e)\b/i.test(t)) return "archive_pdf"
  if (/\b(fiche|dossier)\s*(élève|eleve|student)\b/i.test(t)) return "student_pdf"
  if (/\b(paiement|tr[ée]sorerie|re[çc]u|facture|analytics)\b/i.test(t) && wantsDownload) {
    return "payment_pdf"
  }
  if (/\b(document|documents|mes fichiers)\b/i.test(t) && wantsDownload) return "all"
  if (wantsDownload) return "all"
  return null
}

export function formatDownloadLinksForUser(
  links: DownloadLinkItem[],
  intro?: string,
  baseUrl?: string | null,
): string {
  const available = links.filter((l) => l.available)
  const pending = links.filter((l) => !l.available)

  if (available.length === 0 && pending.length === 0) {
    return intro || "Aucun lien de téléchargement disponible pour le moment."
  }

  const lines: string[] = []
  if (intro) lines.push(intro)
  if (available.length > 0) {
    lines.push("**Liens de téléchargement :**")
    let hasDirectFile = false
    for (const l of available) {
      const abs = toAbsoluteAppUrl(l.url, baseUrl)
      const direct = l.directFile ?? isDirectDownloadPath(l.url)
      if (direct) hasDirectFile = true
      lines.push(`• **${l.label}**`)
      lines.push(abs)
      if (l.note) lines.push(`  ${l.note}`)
    }
    if (hasDirectFile) {
      lines.push("(Ouvrez le lien dans le navigateur pour télécharger — connexion requise.)")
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
