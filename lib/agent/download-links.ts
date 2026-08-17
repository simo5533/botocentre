/** Liens de téléchargement exposés par l’agent IA. */

import {
  ATTEST_DOC,
  BULLETIN_DOC,
  DOC_GENERIC,
  DOC_TRIGGER,
  DOWNLOAD_VERB,
  NAV_ONLY_VERB,
  PAYMENT_DOC,
  SCHEDULE_NOUN,
  STUDENT_FICHE_DOC,
  ARCHIVE_DOC,
  WANT_DOC,
} from "@/lib/agent/multilingual-patterns"
import {
  downloadLinksAuthNote,
  downloadLinksEmpty,
  downloadLinksPendingTitle,
  downloadLinksSectionTitle,
} from "@/lib/agent/download-links-i18n"
import { isDirectDownloadPath, toAbsoluteAppUrl } from "@/lib/app-base-url"
import type { AgentLocale } from "./types"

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
  const wantsFile = DOWNLOAD_VERB.test(t)
  const wantsDoc = WANT_DOC.test(t)

  if (!wantsFile && !wantsDoc && NAV_ONLY_VERB.test(t)) {
    return null
  }

  if (!wantsFile && !wantsDoc && !DOC_TRIGGER.test(t) && !SCHEDULE_NOUN.test(t)) {
    return null
  }

  if (BULLETIN_DOC.test(t)) return "bulletin"
  if (ATTEST_DOC.test(t)) return "attestation"
  if (SCHEDULE_NOUN.test(t)) {
    const personalView = /mon\s+emploi|mes\s+cours|my\s+schedule|today'?s\s+schedule|جدولي|حصصي/i.test(t)
    if (personalView && !wantsFile) return null
    return "emploi"
  }
  if (ARCHIVE_DOC.test(t)) return "archive_pdf"
  if (STUDENT_FICHE_DOC.test(t)) return "student_pdf"
  if (PAYMENT_DOC.test(t) && wantsFile) return "payment_pdf"
  if (DOC_GENERIC.test(t) && wantsFile) return "all"
  if (wantsFile) return "all"
  return null
}

function downloadCta(locale: AgentLocale): string {
  switch (locale) {
    case "ar":
      return "تحميل"
    case "en":
      return "Download"
    case "darija":
    case "fr":
      return "Télécharger"
    default: {
      const _exhaustive: never = locale
      return _exhaustive
    }
  }
}

export function formatDownloadLinksForUser(
  links: DownloadLinkItem[],
  intro?: string,
  baseUrl?: string | null,
  locale: AgentLocale = "fr",
): string {
  const available = links.filter((l) => l.available)
  const pending = links.filter((l) => !l.available)

  if (available.length === 0 && pending.length === 0) {
    return intro || downloadLinksEmpty(locale)
  }

  const lines: string[] = []
  if (intro) lines.push(intro)
  if (available.length > 0) {
    lines.push(downloadLinksSectionTitle(locale))
    let hasDirectFile = false
    const cta = downloadCta(locale)
    for (const l of available) {
      const abs = toAbsoluteAppUrl(l.url, baseUrl)
      const direct = l.directFile ?? isDirectDownloadPath(l.url)
      if (direct) hasDirectFile = true
      const text = direct ? `${cta} ${l.label}` : l.label
      lines.push(`• [${text}](${abs})`)
      if (l.note) lines.push(`  ${l.note}`)
    }
    if (hasDirectFile) {
      lines.push(downloadLinksAuthNote(locale))
    }
  }
  if (pending.length > 0) {
    lines.push("")
    lines.push(downloadLinksPendingTitle(locale))
    for (const l of pending) {
      lines.push(`• ${l.label}${l.note ? ` — ${l.note}` : ""}`)
    }
  }
  return lines.join("\n")
}
