/** Parse agent markdown responses for rich UI cards (no API changes). */

export type ParsedDocumentLink = {
  label: string
  href: string
  kind: "pdf" | "page" | "other"
}

export type ParsedScheduleResult = {
  className: string
  annee?: string
  createdCount?: number
  viewHref?: string
  pdfHref?: string
}

const MD_LINK = /\[([^\]]+)\]\(([^)]+)\)/g

export function extractMarkdownLinks(text: string): ParsedDocumentLink[] {
  const links: ParsedDocumentLink[] = []
  let m: RegExpExecArray | null
  while ((m = MD_LINK.exec(text)) !== null) {
    const label = m[1]!.trim()
    const href = m[2]!.trim()
    const kind = href.includes("export-pdf") || label.toLowerCase().includes("pdf") ? "pdf" : href.startsWith("/admin/") ? "page" : "other"
    links.push({ label, href, kind })
  }
  return links
}

export function parseScheduleGeneration(text: string): ParsedScheduleResult | null {
  if (!/emploi du temps généré/i.test(text)) return null
  const classMatch = text.match(/\*\*([^*]+)\*\*/)
  const anneeMatch = text.match(/\(([^)]+)\)/)
  const createdMatch = text.match(/\*\*(\d+)\*\*\s*cr[ée]neau/i)
  const links = extractMarkdownLinks(text)
  const viewHref = links.find((l) => l.href.includes("classId="))?.href
  const pdfHref = links.find((l) => l.kind === "pdf")?.href
  return {
    className: classMatch?.[1]?.trim() ?? "Groupe",
    annee: anneeMatch?.[1]?.trim(),
    createdCount: createdMatch ? Number(createdMatch[1]) : undefined,
    viewHref,
    pdfHref,
  }
}

export function isErrorLikeMessage(text: string): boolean {
  return /^(impossible|erreur|échec|aucun|plusieurs classes|confirmation requise)/i.test(text.trim())
}

export function isSuccessActionMessage(text: string): boolean {
  return /(cr[ée][ée]|généré|enregistré|confirmé|supprimé|ajouté|mis à jour)/i.test(text) && !isErrorLikeMessage(text)
}
