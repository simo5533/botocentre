/** Texte lisible par la synthèse vocale (sans markdown). */
export function stripMarkdownForSpeech(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/^#+\s*/gm, "")
    .replace(/[•\-]\s/g, " ")
    .replace(/\n+/g, " ")
    .trim()
}
