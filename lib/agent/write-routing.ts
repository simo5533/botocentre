/** Détecte une tâche d’écriture admin (création, paiement, inscription, etc.). */
export function isAdminWriteMessage(message: string): boolean {
  const m = message.toLowerCase()
  return (
    /(?:ajoute|ajouter|crée|creer|créer|create|zid|nouveau|new)\s+(?:un\s+)?(?:élève|eleve|etudiant|étudiant|student)/i.test(
      m,
    ) ||
    /(?:modifie|modifier|update|bloque|débloque)\s+(?:l['’]?)?(?:élève|eleve|student)/i.test(m) ||
    /(?:supprime|supprimer|delete|efface)\s+(?:l['’]?)?(?:élève|eleve|student)/i.test(m) ||
    /(?:enregistre|enregistrer|record|paiement|paye)\s/i.test(m) ||
    /(?:approuve|approuver|approve|refuse|refuser|reject)\s+(?:l['’]?)?inscription/i.test(m) ||
    /(?:crée|creer|créer|create)\s+(?:une\s+)?classe/i.test(m) ||
    /(?:justifie|justifier)\s+(?:l['’]?)?absence/i.test(m) ||
    /(?:crée|creer|créer)\s+(?:un\s+)?(?:événement|evenement|event)/i.test(m)
  )
}
