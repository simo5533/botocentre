/** Texte lisible par la synthèse vocale (sans markdown ni URLs). */
export function stripMarkdownForSpeech(text: string): string {
  return text
    .replace(/\[[^\]]+\]\(https?:\/\/[^)]+\)/gi, "lien PDF")
    .replace(/https?:\/\/[^\s)]+/gi, "lien PDF")
    .replace(/\/api\/[^\s)]+/g, "lien PDF")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/^#+\s*/gm, "")
    .replace(/[•\-]\s/g, " ")
    .replace(/\n+/g, " ")
    .trim()
}
