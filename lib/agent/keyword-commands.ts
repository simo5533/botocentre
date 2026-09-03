/**
 * Compréhension par mots-clés (sans LLM).
 * Verbe + objet + infos (email, montant, nom) → outil.
 */
import { extractEmail, extractStudentNameQuery } from "@/lib/agent/entity-resolution/admin-entity-resolver"
import { detectDownloadDocumentKind } from "@/lib/agent/download-links"
import { extractExplicitClassIdFromQuery } from "@/lib/agent/resolve-classes-for-query"
import {
  ABSENCE_NOUN,
  ADD_VERB,
  APPROVE_ENROLL,
  ATTEST_NOUN,
  CAL_NOUN,
  CLASS_NOUN,
  DEL_VERB,
  ENROLL_NOUN,
  LIST_VERB,
  MOD_VERB,
  PAY_NOUN,
  PERSONNEL_NOUN,
  RANDOM_GRADES,
  GENERATE_SCHEDULE_VERB,
  REJECT_ENROLL,
  SCHEDULE_NOUN,
  STATS_NOUN,
  STUDENT_NOUN,
  TODAY_WORD,
  UNPAID_NOUN,
  YESTERDAY_WORD,
  JUSTIFIED_ABSENCE,
  DOWNLOAD_VERB,
} from "@/lib/agent/multilingual-patterns"
import { completeClassSpec, parseClassSpec } from "@/lib/agent/parse-class-spec"
import { parseRecordPaymentTask } from "@/lib/agent/write-routing"

export type KeywordCommand = {
  toolName: string
  args: Record<string, unknown>
  summary: string
  missing?: string[]
  ask?: string
}

const ADD = ADD_VERB
const DEL = DEL_VERB
const LIST = LIST_VERB
const MOD = MOD_VERB
const STUDENT = STUDENT_NOUN
const CLASS_ = CLASS_NOUN
const PAY = PAY_NOUN
const UNPAID = UNPAID_NOUN
const ENROLL = ENROLL_NOUN
const ABSENCE = ABSENCE_NOUN
const STATS = STATS_NOUN
const CAL = CAL_NOUN
const PERSONNEL = PERSONNEL_NOUN
const ATTEST = ATTEST_NOUN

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
  if (TODAY_WORD.test(message)) return todayISO()
  if (YESTERDAY_WORD.test(message)) {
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
  if (/(?:marque[rz]?|signale[rz]?|note[rz]?|mark|record).{0,40}absent/i.test(text)) return true
  if (/\babsent[es]?\b/i.test(text)) return true
  if (/(?:سجل|اضف).{0,20}(?:غياب|غائب)/i.test(text)) return true
  if (ABSENCE.test(text) && (extractEmail(text) || extractStudentNameQuery(text))) return true
  return false
}

function isGenerateScheduleTask(text: string): boolean {
  if (DOWNLOAD_VERB.test(text) && !GENERATE_SCHEDULE_VERB.test(text)) return false
  if (GENERATE_SCHEDULE_VERB.test(text) && SCHEDULE_NOUN.test(text)) return true
  if (/(?:emploi|edt|planning|horaire|schedule|timetable|جدول).{0,30}(?:auto|automatique|automatic)/i.test(text)) {
    return true
  }
  if (/^(?:classe\s*)?#\s*\d+\s*$|^\d{1,6}\s*$/.test(text.trim())) return true
  return false
}

export function parseKeywordCommand(message: string): KeywordCommand | null {
  const text = message.trim()
  if (!text) return null

  if (isGenerateScheduleTask(text)) {
    const args: Record<string, unknown> = { queryHint: text }
    const classId = extractExplicitClassIdFromQuery(text)
    if (classId) args.classId = classId
    return {
      toolName: "generateClassSchedule",
      args,
      summary: classId ? `Générer l'emploi du temps classe #${classId}` : "Générer l'emploi du temps",
    }
  }

  const downloadKind = detectDownloadDocumentKind(text)
  if (downloadKind) {
    const args: Record<string, unknown> = { documentType: downloadKind, queryHint: text }
    const classMatch = text.match(/\bclasse\s*#?\s*(\d+)/i)
    if (classMatch?.[1]) args.classId = Number(classMatch[1])
    const studentMatch =
      text.match(/#\s*(\d+)/) ||
      text.match(/\b(?:élève|eleve|student|تلميذ|طالب)\s*#?\s*(\d+)/i)
    if (studentMatch?.[1]) args.studentId = Number(studentMatch[1])
    const sem2 = /\b(s2|semestre\s*2|2(?:e|ème)\s*semestre|second\s*semester|الفصل\s*2)\b/i.test(text)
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
    if (JUSTIFIED_ABSENCE.test(text)) args.justified = true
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

  if ((LIST.test(text) && ENROLL.test(text)) || /en attente|pending/i.test(text)) {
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

  if (APPROVE_ENROLL.test(text) && (ENROLL.test(text) || numericId)) {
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

  if (REJECT_ENROLL.test(text) && (ENROLL.test(text) || numericId)) {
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
  if (/^(élèves?|eleves?|students?|pupils?|تلاميذ|تلميذ|طلاب)$/i.test(text)) {
    return { toolName: "listStudents", args: {}, summary: "Lister les élèves" }
  }
  if (/^(impayés?|impayes?|unpaid|غير\s*مدفouع|ما\s*خلص)$/i.test(text)) {
    return { toolName: "listUnpaidStudents", args: {}, summary: "Lister les impayés" }
  }
  if (/^(classes?|class|أقسام|قسم|فصول)$/i.test(text)) {
    return { toolName: "listClasses", args: {}, summary: "Lister les classes" }
  }

  return null
}

function scheduleQueryHasClassFilter(text: string): boolean {
  const spec = parseClassSpec(text)
  if (spec.annee || spec.filiere || spec.name) return true
  return /\b(?:classe|class|قسم|أقسام|année|year|collège|college|إعدادي|ابتدائي|ثانوي)\b/i.test(text)
}

export function isRandomGradesTask(text: string): boolean {
  if (!/\bnotes?\b|grades?|نقط/i.test(text)) return false
  return RANDOM_GRADES.test(text)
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

  if (
    (LIST.test(text) && CLASS_.test(text)) ||
    /mes classes|my classes|classes?\s*dyal/i.test(text) ||
    /^(classes?|class|أقسام|قسم)$/i.test(text)
  ) {
    return { toolName: "professor_list_own_classes", args: {}, summary: "Mes classes" }
  }

  if (SCHEDULE_NOUN.test(text)) {
    if (DOWNLOAD_VERB.test(text) || scheduleQueryHasClassFilter(text)) {
      if (detectDownloadDocumentKind(text)) {
        return {
          toolName: "professor_get_download_links",
          args: {},
          summary: "Liens de téléchargement",
        }
      }
    } else {
      return { toolName: "professor_get_today_schedule", args: {}, summary: "Emploi du temps du jour" }
    }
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

/** Mots-clés Agent IA élève (sans LLM). */
export function parseStudentKeywordCommand(message: string): KeywordCommand | null {
  const text = message.trim()
  if (!text) return null

  const wantsCreateAttestation =
    ATTEST.test(text) &&
    (ADD.test(text) || /g[ée]n[èe]r|demand/i.test(text)) &&
    !DOWNLOAD_VERB.test(text)
  if (wantsCreateAttestation) {
    return {
      toolName: "student_create_attestation",
      args: {},
      summary: "Demander une attestation",
    }
  }

  const downloadKind = detectDownloadDocumentKind(text)
  if (downloadKind) {
    const documentType =
      downloadKind === "bulletin" || downloadKind === "attestation" || downloadKind === "emploi"
        ? downloadKind
        : "all"
    return {
      toolName: "student_get_download_links",
      args: { documentType, queryHint: text },
      summary: "Liens de téléchargement",
    }
  }

  if (ATTEST.test(text)) {
    return { toolName: "student_get_attestations", args: {}, summary: "Mes attestations" }
  }

  if (/\b(notes?|moyenne|relev[ée])\b/i.test(text)) {
    return { toolName: "student_get_grades", args: {}, summary: "Mes notes" }
  }

  if (ABSENCE.test(text)) {
    return { toolName: "student_get_absences", args: {}, summary: "Mes absences" }
  }

  if (SCHEDULE_NOUN.test(text)) {
    return {
      toolName: "student_get_schedule",
      args: { todayOnly: TODAY_WORD.test(text) },
      summary: "Mon emploi du temps",
    }
  }

  if (PAY.test(text)) {
    return { toolName: "student_get_payments", args: {}, summary: "Mes paiements" }
  }

  if (/profil|mes infos|mon compte|who am i/i.test(text)) {
    return { toolName: "student_get_profile", args: {}, summary: "Mon profil" }
  }

  return null
}

/** Mots-clés Agent IA parent (sans LLM). */
export function parseParentKeywordCommand(message: string): KeywordCommand | null {
  const text = message.trim()
  if (!text) return null

  if (/r[ée]clamation|plainte|signaler|message (?:à|a) l[’'][ée]cole|contacter l[’'][ée]cole/i.test(text)) {
    const subjectMatch = text.match(/(?:objet|sujet)\s*[:\-]\s*(.+?)(?:[.;\n]|$)/i)
    const messageMatch = text.match(/(?:message|texte)\s*[:\-]\s*(.+)$/i)
    const subject = subjectMatch?.[1]?.trim()
    const body = messageMatch?.[1]?.trim()
    if (!subject || !body) {
      return {
        toolName: "parent_create_reclamation",
        args: {},
        summary: "Envoyer une communication à l’école",
        missing: ["subject", "message"],
        ask: "Indiquez l’objet et le message, par ex. : objet : Absence — message : Merci de justifier l’absence de lundi.",
      }
    }
    return {
      toolName: "parent_create_reclamation",
      args: { subject, message: body },
      summary: "Envoyer une communication à l’école",
    }
  }

  const downloadKind = detectDownloadDocumentKind(text)
  if (downloadKind === "bulletin" || downloadKind === "all") {
    return {
      toolName: "parent_get_download_links",
      args: { documentType: "bulletin", queryHint: text },
      summary: "Bulletin PDF",
    }
  }

  if (/\b(notes?|moyenne|relev[ée]|bulletin)\b/i.test(text) && !DOWNLOAD_VERB.test(text)) {
    return { toolName: "parent_get_grades", args: {}, summary: "Notes des enfants" }
  }

  if (ABSENCE.test(text)) {
    return { toolName: "parent_get_absences", args: {}, summary: "Absences des enfants" }
  }

  if (SCHEDULE_NOUN.test(text)) {
    return {
      toolName: "parent_get_schedule",
      args: { todayOnly: TODAY_WORD.test(text) },
      summary: "Emploi du temps",
    }
  }

  if (/transport|bus|trajet|navette/i.test(text)) {
    return { toolName: "parent_get_transport", args: {}, summary: "Transport scolaire" }
  }

  if (/messages?|communication/i.test(text)) {
    return { toolName: "parent_get_messages", args: {}, summary: "Messages de classe" }
  }

  if (/enfants?|mes fils|mes filles|who am i|profil/i.test(text)) {
    return { toolName: "parent_get_children", args: {}, summary: "Mes enfants" }
  }

  return null
}
