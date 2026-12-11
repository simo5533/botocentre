import { scheduleSlotsForStudent } from "@/lib/subjects/groups"
import {
  detectDownloadDocumentKind,
  formatDownloadLinksForUser,
  type DownloadDocumentKind,
  type DownloadLinkItem,
} from "@/lib/agent/download-links"

const RETIRED_DOC =
  "Ce document n’est pas proposé dans le centre de soutien. Consultez vos notes, l’emploi du temps ou vos paiements."

export async function buildStudentDownloadLinks(
  studentId: number,
  kind: DownloadDocumentKind = "all",
  baseUrl?: string | null,
): Promise<{ links: DownloadLinkItem[]; message: string }> {
  if (kind === "bulletin" || kind === "attestation" || kind === "archive_pdf") {
    return { links: [], message: RETIRED_DOC }
  }

  const links: DownloadLinkItem[] = []

  if (kind === "emploi" || kind === "all") {
    const { slots } = await scheduleSlotsForStudent(studentId)
    links.push({
      label: "Mon emploi du temps (PDF)",
      url: "/api/student/schedule/export-pdf",
      available: slots.length > 0,
      directFile: true,
      note: slots.length ? undefined : "Aucune séance programmée.",
    })
  }

  const intro = links.some((l) => l.available)
    ? "Voici vos liens de téléchargement :"
    : "Voici ce qui est disponible :"
  return { links, message: formatDownloadLinksForUser(links, intro, baseUrl) }
}

export async function answerStudentDownloadQuestion(
  studentId: number,
  question: string,
  baseUrl?: string | null,
): Promise<string | null> {
  const kind = detectDownloadDocumentKind(question)
  if (!kind) return null
  const { message } = await buildStudentDownloadLinks(studentId, kind, baseUrl)
  return message
}
