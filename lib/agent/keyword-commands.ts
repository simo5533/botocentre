/**
 * Compréhension par mots-clés (sans LLM).
 * Verbe + objet + infos (email, montant, nom) → outil.
 */
import { extractEmail, extractStudentNameQuery } from "@/lib/agent/entity-resolution/admin-entity-resolver"
import { detectDownloadDocumentKind } from "@/lib/agent/download-links"
import { completeClassSpec, parseClassSpec } from "@/lib/agent/parse-class-spec"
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

function todayISO(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Casablanca" })
}

function parseDateInMessage(message: string): string {
  if (/\baujourd['’]?hui\b|\btoday\b/i.test(message)) return todayISO()
  if (/\bhier\b|\byesterday\b/i.test(message)) {
    const d = new Date(`${todayISO()}T12:00:00`)
    d.setDate(d.getDate() - 1)
    return d.toLocaleDateString("en-CA", { timeZone: "Africa/Casablanca" })
  }
  const iso = message.match(/\b(\d{4}-\d{2}-\d{2})\b/)
  if (iso?.[1]) return iso[1]
  const fr = message.match(/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})\b/)
  if (fr) {
    return `${fr[3]}-${String(fr[2]).padStart(2, "0")}-${String(fr[1]).padStart(2, "0")}`
  }
  return todayISO()
}

function isAddAbsence(text: string): boolean {
  if (LIST.test(text) || DEL.test(text)) return false
  if (ADD.test(text) && (ABSENCE.test(text) || /absent/i.test(text))) return true
  if (/(?:marque[rz]?|signale[rz]?|note[rz]?).{0,40}absent/i.test(text)) return true
  if (/\babsent[es]?\b/i.test(text)) return true
  if (ABSENCE.test(text) && (extractEmail(text) || extractStudentNameQuery(text))) return true
  return false
}

export function parseKeywordCommand(message: string): KeywordCommand | null {
  const text = message.trim()
  if (!text) return null

  const downloadKind = detectDownloadDocumentKind(text)
  if (downloadKind) {
    const args: Record<string, unknown> = { documentType: downloadKind, queryHint: text }
    const classMatch = text.match(/\bclasse\s*#?\s*(\d+)/i)
    if (classMatch?.[1]) args.classId = Number(classMatch[1])
    const studentMatch = text.match(/#\s*(\d+)/) || text.match(/\b(?:élève|eleve)\s*#?\s*(\d+)/i)
    if (studentMatch?.[1]) args.studentId = Number(studentMatch[1])
    const sem2 = /\b(s2|semestre\s*2|2(?:e|ème)\s*semestre)\b/i.test(text)
    if (sem2) args.semester = 2
    return {
      toolName: "getDownloadLinks",
      args,
      summary: "Liens de téléchargement",
    }
  }

  const email = extractEmail(text)
  const name = splitName(text)
  const numericId = idIn(text)

  if (isRandomGradesTask(text)) {
    return { toolName: "fillRandomGrades", args: {}, summary: "Remplir des notes aléatoires" }
  }

  if (isAddAbsence(text)) {
    const args: Record<string, unknown> = { date: parseDateInMessage(text) }
    if (numericId) args.studentId = numericId
    if (email) args.email = email
    if (name && !numericId) {
      args.firstName = name.firstName
      args.lastName = name.lastName
      args.name = `${name.firstName} ${name.lastName}`.trim()
    }
    if (/justifi/i.test(text)) args.justified = true
    if (!args.studentId && !args.email && !args.name) {
      return {
        toolName: "createAbsence",
        args,
        summary: "Ajouter une absence",
        missing: ["nom ou email"],
        ask: "Pour qui ? Donnez le nom de l’élève (ex. « ajoute absence Omar Laasri »).",
      }
    }
    return {
      toolName: "createAbsence",
      args,
      summary: `Absence ${args.date} — ${email || args.name || `#${numericId}`}`,
    }
  }

  const payment = parseRecordPaymentTask(text)
  if (payment) {
    return {
      toolName: "recordPayment",
      args: { name: payment.nameQuery, amount: payment.amount },
      summary: `Paiement ${payment.amount} MAD pour ${payment.nameQuery}`,
    }
  }

  if (DEL.test(text) && ABSENCE.test(text)) {
    if (!numericId) {
      return {
        toolName: "deleteAbsence",
        args: {},
        summary: "Supprimer une absence",
        missing: ["absenceId"],
        ask: "Quel numéro d’absence ? (ex. « supprime absence #15 »).",
      }
    }
    return {
      toolName: "deleteAbsence",
      args: { absenceId: numericId },
      summary: `Supprimer l’absence #${numericId}`,
    }
  }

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
    const spec = parseClassSpec(text)
    const args: Record<string, unknown> = {}
    if (spec.filiere) args.filiere = spec.filiere
    if (spec.annee) args.annee = spec.annee
    return {
      toolName: "listClasses",
      args,
      summary: spec.filiere ? `Lister les classes ${spec.filiere}` : "Lister les classes",
    }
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

  if (
    ADD.test(text) &&
    (CLASS_.test(text) || /(?:primaire|coll[eè]ge|lyc[eé]e|tronc commun)/i.test(text)) &&
    !STUDENT.test(text) &&
    !ABSENCE.test(text) &&
    !PAY.test(text)
  ) {
    const spec = completeClassSpec(parseClassSpec(text))
    if (!spec.filiere && !spec.annee) {
      return {
        toolName: "createClass",
        args: {},
        summary: "Créer une classe",
        missing: ["niveau/année"],
        ask: "Quelle classe ? Ex. « crée classe 2ème année collège » ou « crée classe 5ème primaire ».",
      }
    }
    const args: Record<string, unknown> = {}
    if (spec.filiere) args.filiere = spec.filiere
    if (spec.annee) args.annee = spec.annee
    if (spec.name) args.name = spec.name
    if (spec.capacity) args.capacity = spec.capacity
    return {
      toolName: "createClass",
      args,
      summary: `Créer ${spec.annee || spec.filiere}`,
    }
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

export function isRandomGradesTask(text: string): boolean {
  if (!/\bnotes?\b/i.test(text)) return false
  return /al[eé]atoir|random|hasard|fictiv|dummy/i.test(text)
}

function parseProfessorGrade(text: string): { name: string; value: number; moduleName?: string } | null {
  if (!/\bnotes?\b|\bmoyenne\b|\bnote[rz]\b/i.test(text)) return null
  const num = text.match(/\b(\d{1,2}(?:[.,]\d{1,2})?)\s*(?:\/\s*20)?\b/)
  if (!num?.[1]) return null
  const value = Number(String(num[1]).replace(",", "."))
  if (!Number.isFinite(value) || value < 0 || value > 20) return null
  const rest = text.replace(num[0], " ")
  const name = extractStudentNameQuery(
    rest.replace(/\b(?:notes?|moyenne|module|mati[eè]re|semestre|ds)\b/gi, " "),
  )
  if (!name || name.length < 2) return null
  return { name, value }
}

/** Mots-clés Agent IA professeur (sans LLM). */
export function parseProfessorKeywordCommand(message: string): KeywordCommand | null {
  const text = message.trim()
  if (!text) return null

  const email = extractEmail(text)
  const name = splitName(text)

  if (isRandomGradesTask(text)) {
    return {
      toolName: "professor_fill_random_grades",
      args: {},
      summary: "Remplir des notes aléatoires",
    }
  }

  if (isAddAbsence(text)) {
    const args: Record<string, unknown> = { date: parseDateInMessage(text) }
    if (email) args.email = email
    if (name) {
      args.firstName = name.firstName
      args.lastName = name.lastName
      args.name = `${name.firstName} ${name.lastName}`.trim()
    }
    if (!args.email && !args.name) {
      return {
        toolName: "professor_create_absence",
        args,
        summary: "Ajouter une absence",
        missing: ["nom"],
        ask: "Pour quel élève ? Ex. « ajoute absence Omar Laasri ».",
      }
    }
    return {
      toolName: "professor_create_absence",
      args,
      summary: `Absence ${args.date} — ${email || args.name}`,
    }
  }

  if ((LIST.test(text) && ABSENCE.test(text)) || /^(absences?)$/i.test(text)) {
    return { toolName: "professor_list_own_class_absences", args: {}, summary: "Absences de mes classes" }
  }

  const grade = parseProfessorGrade(text)
  if (grade) {
    return {
      toolName: "professor_record_grade",
      args: { name: grade.name, value: grade.value },
      summary: `Note ${grade.value}/20 pour ${grade.name}`,
    }
  }

  if (
    (LIST.test(text) && STUDENT.test(text)) ||
    /mes [ée]l[eè]ves/i.test(text) ||
    /^(élèves?|eleves?)$/i.test(text)
  ) {
    return { toolName: "professor_get_own_class_students", args: {}, summary: "Mes élèves" }
  }

  if ((LIST.test(text) && CLASS_.test(text)) || /mes classes/i.test(text) || /^(classes?)$/i.test(text)) {
    return { toolName: "professor_list_own_classes", args: {}, summary: "Mes classes" }
  }

  if (/emploi|edt|\bmes cours\b|mon emploi/i.test(text)) {
    return { toolName: "professor_get_today_schedule", args: {}, summary: "Emploi du temps du jour" }
  }

  if (detectDownloadDocumentKind(text)) {
    return {
      toolName: "professor_get_download_links",
      args: {},
      summary: "Liens de téléchargement",
    }
  }

  return null
}
