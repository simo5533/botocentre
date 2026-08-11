import { extractStudentNameQuery } from "@/lib/agent/entity-resolution/admin-entity-resolver"

/** Détecte une tâche d’écriture admin (création, modification, suppression, paiement, etc.). */
export function isAdminWriteMessage(message: string): boolean {
  const m = message.toLowerCase()
  return /(?:ajoute|ajouter|crée|creer|créer|create|zid|nouveau|new|modifie|modifier|update|bloque|débloque|debloque|supprime|supprimer|delete|efface|enregistre|enregistrer|record|paiement|paiment|paye|payé|montant|approuve|approuver|approve|refuse|refuser|reject|justifie|justifier|désactive|desactive|active|assigne|affecte|\b(?:dh|mad|dhs|dirhams?)\b)/i.test(
    m,
  )
}

export type ParsedRecordPayment = {
  amount: number
  nameQuery: string
}

/** « Ajouter montant à Omar Laasri 2000 dh » → amount + nom, sans LLM. */
export function parseRecordPaymentTask(message: string): ParsedRecordPayment | null {
  const lower = message.toLowerCase()
  const looksLikePayment =
    /(?:montant|paiement|paiment|paye|payé|impay|\b(?:dh|mad|dhs|dirhams?)\b)/i.test(lower) ||
    /(?:ajoute|ajouter|enregistre|enregistrer).{0,80}\d+/i.test(lower)
  if (!looksLikePayment) return null

  const amountMatch = message.match(/(\d+(?:[.,]\d+)?)\s*(?:dh|mad|dhs|dirhams?)?/i)
  if (!amountMatch?.[1]) return null
  const amount = Number(String(amountMatch[1]).replace(",", "."))
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000) return null

  const withoutAmount = message.replace(amountMatch[0], " ")
  const nameQuery = extractStudentNameQuery(
    withoutAmount.replace(
      /(?:montant|paiement|paiment|paye|payé|dirhams?|\b(?:dh|mad|dhs)\b|\b(?:à|a|pour|de)\b)/gi,
      " ",
    ),
  )
  if (!nameQuery || nameQuery.length < 2) return null
  return { amount, nameQuery }
}
