/**
 * Compréhension par mots-clés (sans LLM).
 * Verbe + objet + infos (email, montant, nom) → outil.
 */
import { extractEmail, extractStudentNameQuery } from "@/lib/agent/entity-resolution/admin-entity-resolver"
import { parseRecordPaymentTask } from "@/lib/agent/write-routing"

export type KeywordCommand = {
  toolName: string
  args: Record<string, unknown>
  summary: string
  missing?: string[]
  ask?: string
}

const ADD = /(?:ajoute|ajouter|ajoutez|crée|creer|créer|create|zid|nouveau|new)\b/i
const DEL = /(?:supprime|supprimer|supprimez|delete|efface|effacer|mhi|enlever|enlève|retire)\b/i
const LIST = /(?:liste|lister|affiche|afficher|montre|montrer|voir|cherche|recherch|donne)\b/i
const MOD = /(?:modifie|modifier|update|change|bloque|débloque|debloque)\b/i

const STUDENT = /(?:élève|eleve|étudiants?|etudiants?|student)/i
const CLASS_ = /(?:classes?)\b/i
const PAY = /(?:montant|paiement|paiment|paye|payé|impay|\b(?:dh|mad|dhs|dirhams?)\b)/i
const UNPAID = /(?:impay|sans paiement|non pay|pas pay)/i
const ENROLL = /(?:inscriptions?|demandes?)/i
const ABSENCE = /(?:absences?)/i
const STATS = /(?:stats?|statistiques?|kpi|dashboard|résumé|resume|priorit)/i
const CAL = /(?:calendrier|événements?|evenements?)/i
const PERSONNEL = /(?:personnel|profs?|professeurs?|secrétariats?|secretaires?)/i
const ATTEST = /(?:attestations?)/i

function splitName(raw: string): { firstName: string; lastName: string } | null {
  const q = extractStudentNameQuery(raw)
  if (!q) return null
  const parts = q.split(/\s+/).filter(Boolean)
  if (parts.length === 0) return null
  if (parts.length === 1) return { firstName: parts[0]!, lastName: parts[0]! }
  return { firstName: parts[0]!, lastName: parts.slice(1).join(" ") }
}

function idIn(message: string): number | undefined {
  const m = message.match(/#\s*(\d+)/) || message.match(/\b(?:id|n[°o])\s*(\d+)/i)
  if (m) return Number(m[1])
  return undefined
}

export function parseKeywordCommand(message: string): KeywordCommand | null {
  const text = message.trim()
  if (!text) return null

  const payment = parseRecordPaymentTask(text)
  if (payment) {
    return {
      toolName: "recordPayment",
      args: { name: payment.nameQuery, amount: payment.amount },
      summary: `Paiement ${payment.amount} MAD pour ${payment.nameQuery}`,
    }
  }

  const email = extractEmail(text)
  const name = splitName(text)
  const numericId = idIn(text)

  if (DEL.test(text) && (STUDENT.test(text) || email || name)) {
    const args: Record<string, unknown> = {}
    if (numericId) args.studentId = numericId
    if (email) args.email = email
    if (name && !numericId) {
      args.firstName = name.firstName
      args.lastName = name.lastName
      args.name = `${name.firstName} ${name.lastName}`.trim()
    }
    if (!args.studentId && !args.email && !args.name) {
      return {
        toolName: "deleteStudent",
        args,
        summary: "Supprimer un élève",
        missing: ["nom ou email"],
        ask: "Qui supprimer ? Donnez le nom ou l’e-mail (ex. « supprime Sara Benali »).",
      }
    }
    return {
      toolName: "deleteStudent",
      args,
      summary: `Supprimer ${email || args.name || `#${numericId}`}`,
    }
  }

  if ((ADD.test(text) && (STUDENT.test(text) || email)) || (ADD.test(text) && email && name)) {
    if (!email) {
      return {
        toolName: "createStudent",
        args: name ? { firstName: name.firstName, lastName: name.lastName } : {},
        summary: "Créer un élève",
        missing: ["email"],
        ask: "Pour créer l’élève, donnez l’e-mail (ex. « ajoute Sara Benali sara@test.com »).",
      }
    }
    const nm = name || { firstName: email.split("@")[0] || "Eleve", lastName: "Nouveau" }
    return {
      toolName: "createStudent",
      args: { firstName: nm.firstName, lastName: nm.lastName, email },
      summary: `Créer ${nm.firstName} ${nm.lastName} <${email}>`,
    }
  }

  if (UNPAID.test(text) || (LIST.test(text) && PAY.test(text) && !DEL.test(text) && !ADD.test(text))) {
    return { toolName: "listUnpaidStudents", args: {}, summary: "Lister les impayés" }
  }

  if (LIST.test(text) && STUDENT.test(text)) {
    const q = extractStudentNameQuery(text)
    return {
      toolName: "listStudents",
      args: q ? { q } : {},
      summary: q ? `Chercher élèves « ${q} »` : "Lister les élèves",
    }
  }

  if (LIST.test(text) && CLASS_.test(text)) {
    return { toolName: "listClasses", args: {}, summary: "Lister les classes" }
  }

  if ((LIST.test(text) && ENROLL.test(text)) || /en attente/i.test(text)) {
    return { toolName: "listPendingEnrollments", args: {}, summary: "Demandes d’inscription" }
  }

  if (LIST.test(text) && ABSENCE.test(text)) {
    return { toolName: "listAbsences", args: {}, summary: "Lister les absences" }
  }

  if (LIST.test(text) && CAL.test(text)) {
    return { toolName: "listCalendarEvents", args: {}, summary: "Lister le calendrier" }
  }

  if (LIST.test(text) && PERSONNEL.test(text)) {
    return { toolName: "listPersonnel", args: {}, summary: "Lister le personnel" }
  }

  if (LIST.test(text) && ATTEST.test(text)) {
    return { toolName: "listAttestations", args: {}, summary: "Lister les attestations" }
  }

  if (STATS.test(text)) {
    return { toolName: "getAdminStatsSummary", args: {}, summary: "Résumé dashboard" }
  }

  if (ADD.test(text) && CLASS_.test(text)) {
    return { toolName: "createClass", args: {}, summary: "Créer une classe" }
  }

  if (DEL.test(text) && CLASS_.test(text) && numericId) {
    return {
      toolName: "deleteClass",
      args: { classId: numericId },
      summary: `Supprimer la classe #${numericId}`,
    }
  }

  if (/(?:approuve|approuver|accepte|valide)/i.test(text) && (ENROLL.test(text) || numericId)) {
    if (!numericId) {
      return {
        toolName: "approveEnrollment",
        args: {},
        summary: "Approuver une inscription",
        missing: ["enrollmentId"],
        ask: "Quel numéro d’inscription ? (ex. « approuve inscription #8 »).",
      }
    }
    return {
      toolName: "approveEnrollment",
      args: { enrollmentId: numericId, password: "Temp1234" },
      summary: `Approuver l’inscription #${numericId}`,
    }
  }

  if (/(?:refuse|refuser|rejette)/i.test(text) && (ENROLL.test(text) || numericId)) {
    if (!numericId) {
      return {
        toolName: "rejectEnrollment",
        args: {},
        summary: "Refuser une inscription",
        missing: ["enrollmentId"],
        ask: "Quel numéro d’inscription ? (ex. « refuse inscription #3 dossier incomplet »).",
      }
    }
    return {
      toolName: "rejectEnrollment",
      args: { enrollmentId: numericId, rejectionReason: "Refusé par l’agent IA" },
      summary: `Refuser l’inscription #${numericId}`,
    }
  }

  if (MOD.test(text) && STUDENT.test(text) && /bloque/i.test(text) && (numericId || email || name)) {
    const args: Record<string, unknown> = { isLoginBlocked: !/débloque|debloque/i.test(text) }
    if (numericId) args.studentId = numericId
    if (email) args.email = email
    if (name) {
      args.firstName = name.firstName
      args.lastName = name.lastName
    }
    return { toolName: "updateStudent", args, summary: "Bloquer / débloquer un élève" }
  }

  // Phrase très courte : un seul mot-clé
  if (/^(élèves?|eleves?|students?)$/i.test(text)) {
    return { toolName: "listStudents", args: {}, summary: "Lister les élèves" }
  }
  if (/^(impayés?|impayes?)$/i.test(text)) {
    return { toolName: "listUnpaidStudents", args: {}, summary: "Lister les impayés" }
  }
  if (/^(classes?)$/i.test(text)) {
    return { toolName: "listClasses", args: {}, summary: "Lister les classes" }
  }

  return null
}
