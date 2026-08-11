/** Détecte une tâche d’écriture admin (création, modification, suppression, etc.). */
export function isAdminWriteMessage(message: string): boolean {
  const m = message.toLowerCase()
  return /(?:ajoute|ajouter|crée|creer|créer|create|zid|nouveau|new|modifie|modifier|update|bloque|débloque|debloque|supprime|supprimer|delete|efface|enregistre|enregistrer|record|paiement|paye|approuve|approuver|approve|refuse|refuser|reject|justifie|justifier|désactive|desactive|active|assigne|affecte)/i.test(
    m,
  )
}
