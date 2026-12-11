import { createCentreGroup } from "@/lib/centre/groups"
import { occupiedSeats, occupiedSeatsByClass } from "@/lib/subjects/groups"
import { recordInvoicePayment } from "@/lib/centre/billing"
/**
 * Outils d’action métier pour l’assistant admin OpenAI (lecture + écriture).
 * Chaque outil exécute réellement Prisma — pas de guide seul.
 */

import bcrypt from "bcryptjs"
import { prisma } from "@/database/db"
import { logger } from "@/lib/logger"
import { createStudentRecord, UNASSIGNED_ANNEE } from "@/lib/admin/create-student"
import { ENROLLMENT_STATUS } from "@/lib/enrollment/constants"
import { ANNEES_VALIDES, getNiveauForAnnee, NIVEAUX, TOUTES_ANNEES } from "@/lib/school-levels"
import { completeClassSpec, normalizeNiveau, resolveAnneeLabel } from "@/lib/agent/parse-class-spec"
import {
  extractEmail,
  extractStudentNameQuery,
  resolveStudentFromArgs,
  studentLookupWhere,
} from "@/lib/agent/entity-resolution/admin-entity-resolver"
import type { AdminToolDefinition, AdminToolResult } from "./admin-tool-types"
import { fillRandomGrades } from "@/lib/agent/fill-random-grades"

function num(v: unknown): number | undefined {
  if (typeof v === "number" && Number.isFinite(v)) return v
  if (typeof v === "string" && /^\d+$/.test(v.trim())) return Number.parseInt(v, 10)
  return undefined
}

function str(v: unknown): string {
  return v == null ? "" : String(v).trim()
}

function currentYearMonth(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
}

export const actionToolDefinitions: AdminToolDefinition[] = [
  {
    name: "createStudent",
    description:
      "Crée un élève via l’assistant. Requis uniquement: firstName, lastName, email. annee et le reste sont optionnels (mot de passe généré sinon).",
    parameters: {
      type: "object",
      properties: {
        firstName: { type: "string", description: "Prénom" },
        lastName: { type: "string", description: "Nom" },
        email: { type: "string", description: "Email unique" },
        annee: { type: "string", description: "Année (optionnel)" },
        password: { type: "string", description: "Mot de passe ≥6 (optionnel)" },
        phone: { type: "string", description: "Téléphone" },
        classId: { type: "number", description: "ID classe" },
        fatherName: { type: "string", description: "Père" },
        motherName: { type: "string", description: "Mère" },
        codeMassar: { type: "string", description: "Code MASSAR" },
      },
      required: ["firstName", "lastName", "email"],
    },
  },
  {
    name: "updateStudent",
    description: "Modifie un élève existant (par studentId). Champs fournis uniquement.",
    parameters: {
      type: "object",
      properties: {
        studentId: { type: "number", description: "ID élève" },
        firstName: { type: "string", description: "Prénom" },
        lastName: { type: "string", description: "Nom" },
        email: { type: "string", description: "Email" },
        phone: { type: "string", description: "Téléphone" },
        annee: { type: "string", description: "Année" },
        classId: { type: "number", description: "ID classe (0 pour retirer)" },
        password: { type: "string", description: "Nouveau mot de passe ≥6" },
        isLoginBlocked: { type: "boolean", description: "Bloquer la connexion" },
        financialStatus: { type: "string", description: "PAID ou UNPAID", enum: ["PAID", "UNPAID"] },
      },
      required: ["studentId"],
    },
  },
  {
    name: "deleteStudent",
    description:
      "Supprime définitivement un élève. Identifie par studentId, email, ou firstName+lastName / name. Action irréversible.",
    parameters: {
      type: "object",
      properties: {
        studentId: { type: "number", description: "ID élève si connu" },
        email: { type: "string", description: "E-mail de l’élève" },
        firstName: { type: "string", description: "Prénom" },
        lastName: { type: "string", description: "Nom" },
        name: { type: "string", description: "Nom complet si prénom/nom non séparés" },
        confirm: {
          type: "boolean",
          description: "true pour confirmer la suppression",
        },
      },
    },
  },
  {
    name: "listStudents",
    description: "Liste / recherche des élèves.",
    parameters: {
      type: "object",
      properties: {
        q: { type: "string", description: "Recherche nom ou email" },
        take: { type: "number", description: "Max résultats (défaut 20)" },
      },
    },
  },
  {
    name: "getStudent",
    description: "Détail d’un élève par id, email ou nom.",
    parameters: {
      type: "object",
      properties: {
        studentId: { type: "number", description: "ID" },
        email: { type: "string", description: "Email" },
        firstName: { type: "string", description: "Prénom" },
        lastName: { type: "string", description: "Nom" },
        name: { type: "string", description: "Nom complet" },
      },
    },
  },
  {
    name: "listUnpaidStudents",
    description: "Élèves sans paiement mensuel pour un mois (défaut mois courant).",
    parameters: {
      type: "object",
      properties: {
        yearMonth: { type: "string", description: "AAAA-MM" },
        take: { type: "number", description: "Max (défaut 30)" },
      },
    },
  },
  {
    name: "recordPayment",
    description:
      "Enregistre un paiement mensuel. Identifie l’élève par studentId, email, ou firstName+lastName / name. Requis: amount.",
    parameters: {
      type: "object",
      properties: {
        invoiceId: { type: "number", description: "Échéance du centre" },
        requestKey: { type: "string", description: "UUID stable pour cet encaissement" },
        studentId: { type: "number", description: "ID élève si connu" },
        email: { type: "string", description: "E-mail élève" },
        firstName: { type: "string", description: "Prénom" },
        lastName: { type: "string", description: "Nom" },
        name: { type: "string", description: "Nom complet" },
        amount: { type: "number", description: "Montant en MAD" },
        yearMonth: { type: "string", description: "AAAA-MM (défaut mois courant)" },
        note: { type: "string", description: "Note" },
        paymentMethod: {
          type: "string",
          description: "CASH|CHEQUE|TRANSFER|OTHER",
          enum: ["CASH", "CHEQUE", "TRANSFER", "OTHER"],
        },
      },
      required: ["amount"],
    },
  },
  {
    name: "deletePayment",
    description: "Supprime un paiement mensuel (paymentId).",
    parameters: {
      type: "object",
      properties: {
        paymentId: { type: "number", description: "ID paiement" },
        confirm: { type: "boolean", description: "Doit être true pour confirmer" },
      },
      required: ["paymentId"],
    },
  },
  {
    name: "listPendingEnrollments",
    description: "Demandes d’inscription en attente.",
    parameters: {
      type: "object",
      properties: {
        take: { type: "number", description: "Max (défaut 20)" },
      },
    },
  },
  {
    name: "approveEnrollment",
    description: "Approuve une demande d’inscription et crée le compte élève.",
    parameters: {
      type: "object",
      properties: {
        enrollmentId: { type: "number", description: "ID demande" },
        password: { type: "string", description: "Mot de passe initial ≥6" },
        classId: { type: "number", description: "Groupe optionnel" },
      },
      required: ["enrollmentId", "password"],
    },
  },
  {
    name: "rejectEnrollment",
    description: "Refuse une demande d’inscription.",
    parameters: {
      type: "object",
      properties: {
        enrollmentId: { type: "number", description: "ID demande" },
        rejectionReason: { type: "string", description: "Motif" },
      },
      required: ["enrollmentId", "rejectionReason"],
    },
  },
  {
    name: "listClasses",
    description: "Liste les groupes avec effectifs.",
    parameters: {
      type: "object",
      properties: {
        annee: { type: "string", description: "Filtrer par année" },
        filiere: { type: "string", description: "Primaire|Collège|Lycée" },
      },
    },
  },
  {
    name: "createClass",
    description:
      "Crée un groupe. Requis: filiere (Primaire|Collège|Lycée) et/ou annee (ex. « 2ème année collège »). Ne jamais forcer Primaire si un autre niveau est dit.",
    parameters: {
      type: "object",
      properties: {
        subjectId: { type: "number", description: "Matière du groupe (catalogue du centre)" },
        annee: { type: "string", description: "Année : 1ère année primaire, 2ème année collège, Tronc commun Sciences…" },
        filiere: { type: "string", description: "Primaire|Collège|Lycée" },
        capacity: { type: "number", description: "Capacité (défaut 30)" },
        name: { type: "string", description: "Nom du groupe (optionnel, sinon généré)" },
      },
    },
  },
  {
    name: "updateClass",
    description: "Modifie un groupe (classId + champs).",
    parameters: {
      type: "object",
      properties: {
        classId: { type: "number", description: "ID classe" },
        name: { type: "string", description: "Nom" },
        filiere: { type: "string", description: "Primaire|Collège|Lycée" },
        annee: { type: "string", description: "Année scolaire" },
        capacity: { type: "number", description: "Capacité" },
      },
      required: ["classId"],
    },
  },
  {
    name: "deleteClass",
    description: "Supprime un groupe (classId). Les élèves sont détachés.",
    parameters: {
      type: "object",
      properties: {
        classId: { type: "number", description: "ID classe" },
        confirm: { type: "boolean", description: "Doit être true pour confirmer" },
      },
      required: ["classId"],
    },
  },
  {
    name: "createAbsence",
    description:
      "Enregistre une absence. Requis: nom/email/studentId de l’élève. date optionnelle (YYYY-MM-DD, défaut aujourd’hui).",
    parameters: {
      type: "object",
      properties: {
        studentId: { type: "number", description: "ID élève" },
        email: { type: "string", description: "E-mail élève" },
        firstName: { type: "string", description: "Prénom" },
        lastName: { type: "string", description: "Nom" },
        name: { type: "string", description: "Nom complet" },
        date: { type: "string", description: "Date YYYY-MM-DD (défaut aujourd’hui)" },
        slotId: { type: "number", description: "ID créneau emploi du temps (optionnel)" },
        classId: { type: "number", description: "ID classe si l’élève n’en a pas" },
        justified: { type: "boolean", description: "true = justifiée" },
      },
    },
  },
  {
    name: "listAbsences",
    description: "Liste les absences récentes.",
    parameters: {
      type: "object",
      properties: {
        take: { type: "number", description: "Max (défaut 30)" },
        studentId: { type: "number", description: "Filtrer élève" },
      },
    },
  },
  {
    name: "justifyAbsence",
    description: "Marque une absence justifiée ou non.",
    parameters: {
      type: "object",
      properties: {
        absenceId: { type: "number", description: "ID absence" },
        justified: { type: "boolean", description: "true = justifiée" },
      },
      required: ["absenceId", "justified"],
    },
  },
  {
    name: "deleteAbsence",
    description: "Supprime une absence (absenceId).",
    parameters: {
      type: "object",
      properties: {
        absenceId: { type: "number", description: "ID absence" },
        confirm: { type: "boolean", description: "Doit être true pour confirmer" },
      },
      required: ["absenceId"],
    },
  },
  {
    name: "listAttestations",
    description: "Liste des demandes d’attestation.",
    parameters: {
      type: "object",
      properties: {
        status: {
          type: "string",
          description: "EN_COURS|TERMINEE|ANNULEE",
          enum: ["EN_COURS", "TERMINEE", "ANNULEE"],
        },
        take: { type: "number", description: "Max" },
      },
    },
  },
  {
    name: "updateAttestationStatus",
    description: "Change le statut d’une attestation.",
    parameters: {
      type: "object",
      properties: {
        attestationId: { type: "number", description: "ID" },
        status: {
          type: "string",
          description: "EN_COURS|TERMINEE|ANNULEE",
          enum: ["EN_COURS", "TERMINEE", "ANNULEE"],
        },
      },
      required: ["attestationId", "status"],
    },
  },
  {
    name: "listCalendarEvents",
    description: "Événements calendrier à venir ou récents.",
    parameters: {
      type: "object",
      properties: {
        take: { type: "number", description: "Max" },
      },
    },
  },
  {
    name: "createCalendarEvent",
    description: "Crée un événement calendrier.",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string", description: "Titre" },
        date: { type: "string", description: "Date affichée (ex. 15 septembre 2026)" },
        type: {
          type: "string",
          description: "event|exam|inscription|holiday|semester|excursion",
          enum: ["event", "exam", "inscription", "holiday", "semester", "excursion"],
        },
        category: { type: "string", description: "Catégorie libre" },
        description: { type: "string", description: "Description" },
      },
      required: ["title", "date", "type", "category"],
    },
  },
  {
    name: "updateCalendarEvent",
    description: "Modifie un événement calendrier (eventId + champs).",
    parameters: {
      type: "object",
      properties: {
        eventId: { type: "number", description: "ID événement" },
        title: { type: "string", description: "Titre" },
        date: { type: "string", description: "Date affichée" },
        type: {
          type: "string",
          description: "event|exam|inscription|holiday|semester|excursion",
          enum: ["event", "exam", "inscription", "holiday", "semester", "excursion"],
        },
        category: { type: "string", description: "Catégorie" },
        description: { type: "string", description: "Description" },
      },
      required: ["eventId"],
    },
  },
  {
    name: "deleteCalendarEvent",
    description: "Supprime un événement calendrier (eventId).",
    parameters: {
      type: "object",
      properties: {
        eventId: { type: "number", description: "ID événement" },
        confirm: { type: "boolean", description: "Doit être true pour confirmer" },
      },
      required: ["eventId"],
    },
  },
  {
    name: "listPersonnel",
    description: "Liste le personnel (admins/profs/secrétariat/chauffeurs).",
    parameters: {
      type: "object",
      properties: {
        role: {
          type: "string",
          description: "SUPER_ADMIN|SCOLARITE|PROFESSEUR|DRIVER",
        },
        take: { type: "number", description: "Max" },
      },
    },
  },
  {
    name: "createPersonnel",
    description:
      "Crée un membre du personnel. Requis: firstName, lastName, email. role optionnel (PROFESSEUR par défaut). password généré sinon.",
    parameters: {
      type: "object",
      properties: {
        firstName: { type: "string", description: "Prénom" },
        lastName: { type: "string", description: "Nom" },
        email: { type: "string", description: "Email unique" },
        role: {
          type: "string",
          description: "SCOLARITE|PROFESSEUR|DRIVER",
          enum: ["SCOLARITE", "PROFESSEUR", "DRIVER"],
        },
        password: { type: "string", description: "Mot de passe ≥6 (optionnel)" },
        phone: { type: "string", description: "Téléphone" },
      },
      required: ["firstName", "lastName", "email"],
    },
  },
  {
    name: "updatePersonnel",
    description: "Modifie un membre du personnel (personnelId + champs).",
    parameters: {
      type: "object",
      properties: {
        personnelId: { type: "number", description: "ID personnel" },
        firstName: { type: "string", description: "Prénom" },
        lastName: { type: "string", description: "Nom" },
        email: { type: "string", description: "Email" },
        phone: { type: "string", description: "Téléphone" },
        role: {
          type: "string",
          description: "SCOLARITE|PROFESSEUR|DRIVER",
          enum: ["SCOLARITE", "PROFESSEUR", "DRIVER"],
        },
        isActive: { type: "boolean", description: "Actif" },
        password: { type: "string", description: "Nouveau mot de passe ≥6" },
      },
      required: ["personnelId"],
    },
  },
  {
    name: "deletePersonnel",
    description: "Désactive un membre du personnel (personnelId).",
    parameters: {
      type: "object",
      properties: {
        personnelId: { type: "number", description: "ID personnel" },
        confirm: { type: "boolean", description: "Doit être true pour confirmer" },
      },
      required: ["personnelId"],
    },
  },
  {
    name: "getAdminStatsSummary",
    description: "KPI dashboard (élèves, attestations).",
    parameters: { type: "object", properties: {} },
  },
]

async function execCreateStudent(args: Record<string, unknown>): Promise<AdminToolResult> {
  // Assistant only: firstName + lastName + email suffisent ; annee optionnelle.
  const anneeRaw = str(args.annee)
  const annee =
    anneeRaw && (ANNEES_VALIDES as readonly string[]).includes(anneeRaw)
      ? anneeRaw
      : UNASSIGNED_ANNEE

  const result = await createStudentRecord({
    firstName: str(args.firstName),
    lastName: str(args.lastName),
    email: str(args.email),
    annee,
    password: str(args.password) || undefined,
    phone: str(args.phone) || undefined,
    fatherName: str(args.fatherName) || undefined,
    motherName: str(args.motherName) || undefined,
    codeMassar: str(args.codeMassar) || undefined,
    classId: num(args.classId) ?? null,
  })
  if (result.ok === false) return { success: false, error: result.error }
  return {
    success: true,
    data: {
      student: result.student,
      temporaryPassword: result.temporaryPassword,
      passwordWasGenerated: result.passwordWasGenerated,
      message: result.passwordWasGenerated
        ? `Élève créé. Mot de passe temporaire : ${result.temporaryPassword}`
        : "Élève créé.",
    },
  }
}

async function execUpdateStudent(args: Record<string, unknown>): Promise<AdminToolResult> {
  let studentId = num(args.studentId)
  if (!studentId) {
    const resolved = await resolveStudentFromArgs(args)
    if (resolved.status === "ambiguous") return { success: false, error: resolved.message }
    if (resolved.status !== "resolved") return { success: false, error: resolved.message }
    studentId = resolved.match.id
  }
  const data: Record<string, unknown> = {}
  if (args.firstName != null) data.firstName = str(args.firstName)
  if (args.lastName != null) data.lastName = str(args.lastName)
  if (args.email != null) data.email = str(args.email).toLowerCase()
  if (args.phone != null) data.phone = str(args.phone) || null
  if (args.annee != null) {
    data.annee = str(args.annee)
    data.filiere = getNiveauForAnnee(str(args.annee)) ?? undefined
  }
  if (args.classId !== undefined) {
    const cid = num(args.classId)
    if (cid) {
      const group = await prisma.classe.findUnique({ where: { id: cid } })
      if (group?.subjectId || await prisma.studentSubjectEnrollment.count({ where: { studentId } })) return { success: false, error: "Affectez ce groupe depuis l’inscription matière du centre." }
    }
    data.classId = cid && cid > 0 ? cid : null
  }
  if (args.financialStatus === "PAID" || args.financialStatus === "UNPAID") {
    data.financialStatus = args.financialStatus
  }
  if (typeof args.isLoginBlocked === "boolean") data.isLoginBlocked = args.isLoginBlocked
  if (str(args.password).length >= 6) {
    data.password = await bcrypt.hash(str(args.password), 10)
  }
  if (Object.keys(data).length === 0) return { success: false, error: "Aucun champ à mettre à jour" }
  try {
    const student = await prisma.student.update({
      where: { id: studentId },
      data,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        annee: true,
        classId: true,
        financialStatus: true,
        isLoginBlocked: true,
      },
    })
    return { success: true, data: { student, message: "Élève mis à jour." } }
  } catch (e) {
    logger.error("[admin-action] updateStudent", e)
    return { success: false, error: e instanceof Error ? e.message : "Mise à jour impossible" }
  }
}

async function execDeleteStudent(args: Record<string, unknown>): Promise<AdminToolResult> {
  const resolved = await resolveStudentFromArgs(args)
  if (resolved.status === "ambiguous") return { success: false, error: resolved.message }
  if (resolved.status !== "resolved") {
    return { success: false, error: resolved.message }
  }
  if (args.confirm !== true) {
    return { success: false, error: "confirm=true obligatoire pour supprimer" }
  }
  try {
    const student = await prisma.student.delete({
      where: { id: resolved.match.id },
      select: { id: true, firstName: true, lastName: true, email: true },
    })
    return { success: true, data: { deleted: student, message: `Élève ${student.firstName} ${student.lastName} supprimé.` } }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : "Suppression impossible" }
  }
}

async function execListStudents(args: Record<string, unknown>): Promise<AdminToolResult> {
  const q = str(args.q)
  const take = Math.min(50, Math.max(1, num(args.take) || 20))
  const email = extractEmail(q)
  const name = extractStudentNameQuery(q) || q
  const where = q
    ? {
        OR: [
          ...(email ? [{ email: { equals: email, mode: "insensitive" as const } }] : []),
          ...((studentLookupWhere(name) as { OR: object[] }).OR ?? []),
        ],
      }
    : {}
  const [items, total] = await Promise.all([
    prisma.student.findMany({
      where,
      take,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        annee: true,
        filiere: true,
        classId: true,
        financialStatus: true,
      },
    }),
    prisma.student.count({ where }),
  ])
  return { success: true, data: { total, items } }
}

async function execGetStudent(args: Record<string, unknown>): Promise<AdminToolResult> {
  const resolved = await resolveStudentFromArgs(args)
  if (resolved.status === "ambiguous") return { success: false, error: resolved.message }
  if (resolved.status !== "resolved") return { success: false, error: resolved.message }
  const student = await prisma.student.findUnique({
    where: { id: resolved.match.id },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      annee: true,
      filiere: true,
      classId: true,
      financialStatus: true,
      isLoginBlocked: true,
      codeMassar: true,
      createdAt: true,
    },
  })
  if (!student) return { success: false, error: "Élève introuvable" }
  return { success: true, data: { student } }
}

async function execListUnpaid(args: Record<string, unknown>): Promise<AdminToolResult> {
  const yearMonth = str(args.yearMonth) || currentYearMonth()
  const take = Math.min(80, Math.max(1, num(args.take) || 30))
  const paid = await prisma.studentMonthlyPaymentEntry.findMany({
    where: { yearMonth },
    select: { studentId: true },
    distinct: ["studentId"],
  })
  const paidIds = new Set(paid.map((p) => p.studentId))
  const students = await prisma.student.findMany({
    take: 800,
    orderBy: { lastName: "asc" },
    select: { id: true, firstName: true, lastName: true, email: true, annee: true },
  })
  const unpaid = students.filter((s) => !paidIds.has(s.id)).slice(0, take)
  return {
    success: true,
    data: {
      yearMonth,
      count: unpaid.length,
      students: unpaid.map((s) => ({
        id: s.id,
        name: `${s.firstName} ${s.lastName}`,
        email: s.email,
        annee: s.annee,
      })),
    },
  }
}

async function execRecordPayment(args: Record<string, unknown>, adminId?: number): Promise<AdminToolResult> {
  const amount = typeof args.amount === "number" ? args.amount : Number(args.amount)
  if (!Number.isFinite(amount) || amount <= 0) {
    return { success: false, error: "Montant valide requis" }
  }
  const resolved = await resolveStudentFromArgs(args)
  if (resolved.status === "ambiguous") return { success: false, error: resolved.message }
  if (resolved.status !== "resolved") return { success: false, error: resolved.message }
  const studentId = resolved.match.id
  const yearMonth = str(args.yearMonth) || currentYearMonth()
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(yearMonth)) {
    return { success: false, error: "yearMonth invalide (AAAA-MM)" }
  }
  const method = str(args.paymentMethod) || "CASH"
  const managed = await prisma.studentSubjectEnrollment.count({ where: { studentId } })
  if (managed) {
    const invoiceId = num(args.invoiceId), requestKey = str(args.requestKey)
    if (!invoiceId || !requestKey || !adminId) return { success: false, error: "Pour le centre, utilisez une échéance dans Trésorerie (invoiceId et référence unique de paiement requis)." }
    const invoice = await prisma.centreInvoice.findFirst({ where: { id: invoiceId, studentId, yearMonth } })
    if (!invoice) return { success: false, error: "Échéance incompatible avec cet élève ou ce mois." }
    const result = await recordInvoicePayment({ invoiceId, amount, paymentMethod: method, requestKey, adminId })
    return { success: true, data: { entry: { id: result.id, studentId, yearMonth, amount }, receiptNumber: result.receiptNumber, message: "Paiement rattaché à l'échéance, reçu disponible dans Trésorerie." } }
  }
  const entry = await prisma.studentMonthlyPaymentEntry.create({
    data: {
      studentId,
      yearMonth,
      amount,
      note: str(args.note) || null,
      paymentMethod: ["CASH", "CHEQUE", "TRANSFER", "OTHER"].includes(method) ? method : "CASH",
    },
  })
  return {
    success: true,
    data: {
      entry: { id: entry.id, studentId, yearMonth, amount: Number(entry.amount) },
      studentName: resolved.match.label,
      message: `Paiement ${amount} MAD enregistré pour ${resolved.match.label} (${yearMonth}).`,
    },
  }
}

async function execDeletePayment(args: Record<string, unknown>): Promise<AdminToolResult> {
  const paymentId = num(args.paymentId)
  if (!paymentId) return { success: false, error: "paymentId requis" }
  if (args.confirm !== true) return { success: false, error: "confirm=true obligatoire pour supprimer" }
  try {
    const payment = await prisma.studentMonthlyPaymentEntry.findUnique({ where: { id: paymentId }, include: { centreAllocations: true } })
    if (payment?.receiptNumber || payment?.centreInvoiceId || payment?.centreAllocations.length) return { success: false, error: "Ce paiement est associé au suivi du centre et doit être conservé dans l’historique." }
    await prisma.studentMonthlyPaymentEntry.delete({ where: { id: paymentId } })
    return { success: true, data: { deleted: true, paymentId, message: `Paiement #${paymentId} supprimé.` } }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : "Suppression impossible" }
  }
}

async function execListPendingEnrollments(args: Record<string, unknown>): Promise<AdminToolResult> {
  const take = Math.min(50, Math.max(1, num(args.take) || 20))
  const items = await prisma.studentEnrollmentRequest.findMany({
    where: { status: ENROLLMENT_STATUS.PENDING, registrationType: "school" },
    orderBy: { createdAt: "desc" },
    take,
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      annee: true,
      filiere: true,
      createdAt: true,
    },
  })
  const pendingCount = await prisma.studentEnrollmentRequest.count({
    where: { status: ENROLLMENT_STATUS.PENDING, registrationType: "school" },
  })
  return { success: true, data: { pendingCount, items } }
}

async function execApproveEnrollment(
  args: Record<string, unknown>,
  adminId?: number,
): Promise<AdminToolResult> {
  const enrollmentId = num(args.enrollmentId)
  const password = str(args.password)
  if (!enrollmentId || password.length < 6) {
    return { success: false, error: "enrollmentId et password (≥6) requis" }
  }
  const enrollment = await prisma.studentEnrollmentRequest.findUnique({ where: { id: enrollmentId } })
  if (!enrollment) return { success: false, error: "Demande introuvable" }
  if (enrollment.status !== ENROLLMENT_STATUS.PENDING) {
    return { success: false, error: "Demande déjà traitée" }
  }
  const email = enrollment.email.trim().toLowerCase()
  if (await prisma.student.findUnique({ where: { email } })) {
    return { success: false, error: "Un compte existe déjà avec cet email" }
  }
  const filiere = getNiveauForAnnee(enrollment.annee) ?? enrollment.filiere
  let classId = num(args.classId) ?? null
  if (classId) {
    const group = await prisma.classe.findUnique({ where: { id: classId } })
    if (group?.subjectId) return { success: false, error: "Créez le compte sans groupe puis inscrivez l’élève aux matières." }
  }
  const hashedPassword = await bcrypt.hash(password, 10)
  const result = await prisma.$transaction(async (tx) => {
    const student = await tx.student.create({
      data: {
        firstName: enrollment.firstName,
        lastName: enrollment.lastName,
        email,
        password: hashedPassword,
        filiere,
        annee: enrollment.annee,
        phone: enrollment.phone,
        ...(classId != null && { classId }),
      },
      select: { id: true, firstName: true, lastName: true, email: true, classId: true },
    })
    await tx.studentEnrollmentRequest.update({
      where: { id: enrollmentId },
      data: {
        status: ENROLLMENT_STATUS.APPROVED,
        reviewedByAdminId: adminId ?? null,
        reviewedAt: new Date(),
        createdStudentId: student.id,
      },
    })
    return student
  })
  return {
    success: true,
    data: { student: result, message: `Inscription #${enrollmentId} approuvée. Compte créé.` },
  }
}

async function execRejectEnrollment(
  args: Record<string, unknown>,
  adminId?: number,
): Promise<AdminToolResult> {
  const enrollmentId = num(args.enrollmentId)
  const reason = str(args.rejectionReason)
  if (!enrollmentId || !reason) return { success: false, error: "enrollmentId et rejectionReason requis" }
  const enrollment = await prisma.studentEnrollmentRequest.findUnique({ where: { id: enrollmentId } })
  if (!enrollment) return { success: false, error: "Demande introuvable" }
  if (enrollment.status !== ENROLLMENT_STATUS.PENDING) {
    return { success: false, error: "Demande déjà traitée" }
  }
  await prisma.studentEnrollmentRequest.update({
    where: { id: enrollmentId },
    data: {
      status: ENROLLMENT_STATUS.REJECTED,
      rejectionReason: reason,
      reviewedByAdminId: adminId ?? null,
      reviewedAt: new Date(),
    },
  })
  return { success: true, data: { message: `Demande #${enrollmentId} refusée.` } }
}

async function execListClasses(args: Record<string, unknown>): Promise<AdminToolResult> {
  const annee = str(args.annee) || undefined
  const filiereRaw = str(args.filiere)
  const filiere =
    filiereRaw && (NIVEAUX as readonly string[]).includes(filiereRaw) ? filiereRaw : undefined
  const classes = await prisma.classe.findMany({
    where: {
      ...(annee ? { annee } : {}),
      ...(filiere ? { filiere } : {}),
    },
    orderBy: [{ createdAt: "desc" }, { name: "asc" }],
    include: { _count: { select: { students: true } } },
  })
  const occupied = await occupiedSeatsByClass(classes.map(c => c.id))
  return {
    success: true,
    data: {
      items: classes.map((c) => ({
        id: c.id,
        name: c.name,
        filiere: c.filiere,
        annee: c.annee,
        capacity: c.capacity,
        studentCount: occupied.get(c.id) ?? 0,
      })),
    },
  }
}

async function execCreateClass(args: Record<string, unknown>): Promise<AdminToolResult> {
  const subjectId = num(args.subjectId)
  if (!subjectId) return { success: false, error: "Pour créer un groupe du centre, choisissez aussi sa matière (subjectId dans le catalogue)." }
  const annee = resolveAnneeLabel(str(args.annee), normalizeNiveau(str(args.filiere))) ?? str(args.annee)
  const classe = await createCentreGroup({ subjectId, annee, capacity: num(args.capacity), name: str(args.name) || undefined })
  return { success: true, data: { classe, message: `Groupe ${classe.name} créé.` } }
}

async function execUpdateClass(args: Record<string, unknown>): Promise<AdminToolResult> {
  const classId = num(args.classId)
  if (!classId) return { success: false, error: "classId requis" }
  const data: Record<string, unknown> = {}
  if (args.name != null) data.name = str(args.name)
  if (args.capacity != null) data.capacity = Math.min(200, Math.max(1, num(args.capacity) || 30))
  if (args.annee != null) {
    const anneeVal = str(args.annee) || null
    data.annee = anneeVal
    const levelFromAnnee = anneeVal ? getNiveauForAnnee(anneeVal) : null
    if (levelFromAnnee) data.filiere = levelFromAnnee
  } else if (args.filiere != null) {
    data.filiere = str(args.filiere)
  }
  if (Object.keys(data).length === 0) return { success: false, error: "Aucun champ à mettre à jour" }
  if (args.capacity != null && await occupiedSeats(classId) > Number(data.capacity)) return { success: false, error: "La capacité serait inférieure à l’effectif actif." }
  if (args.annee != null && await prisma.studentSubjectEnrollment.count({ where: { classId } })) return { success: false, error: "Créez un nouveau groupe pour changer l’année d’un groupe inscrit." }
  try {
    const classe = await prisma.classe.update({
      where: { id: classId },
      data,
      select: { id: true, name: true, filiere: true, annee: true, capacity: true },
    })
    return { success: true, data: { classe, message: "Groupe mis à jour." } }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : "Mise à jour impossible" }
  }
}

async function execDeleteClass(args: Record<string, unknown>): Promise<AdminToolResult> {
  const classId = num(args.classId)
  if (!classId) return { success: false, error: "classId requis" }
  if (args.confirm !== true) return { success: false, error: "confirm=true obligatoire pour supprimer" }
  if (await prisma.studentSubjectEnrollment.count({ where: { classId } })) return { success: false, error: "Ce groupe possède des inscriptions, conservez son historique." }
  try {
    await prisma.$transaction([
      prisma.moduleGradeConfig.deleteMany({ where: { classId } }),
      prisma.student.updateMany({ where: { classId }, data: { classId: null } }),
      prisma.classe.delete({ where: { id: classId } }),
    ])
    return { success: true, data: { deleted: true, classId, message: `Groupe #${classId} supprimé.` } }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : "Suppression impossible" }
  }
}

function todayISOCasablanca(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Casablanca" })
}

function monday0FromDate(dateStr: string): number {
  const js = new Date(`${dateStr}T12:00:00`).getDay()
  return js === 0 ? 6 : js - 1
}

type SlotResolveOk = {
  ok: true
  slot: { id: number; subject: string; classId: number }
  classe: { name: string; filiere: string | null; annee: string | null }
}
type SlotResolveErr = { ok: false; error: string }

const slotSelect = { id: true, subject: true, classId: true } as const

async function slotWithClasse(
  slot: { id: number; subject: string; classId: number },
): Promise<SlotResolveOk> {
  const classe = await prisma.classe.findUnique({
    where: { id: slot.classId },
    select: { name: true, filiere: true, annee: true },
  })
  return {
    ok: true,
    slot,
    classe: {
      name: classe?.name ?? "Groupe",
      filiere: classe?.filiere ?? null,
      annee: classe?.annee ?? null,
    },
  }
}

async function findOrCreateAbsenceClass(student: {
  classId: number | null
  annee: string | null
  filiere: string | null
}): Promise<number> {
  if (student.classId) return student.classId
  const annee =
    student.annee && TOUTES_ANNEES.includes(student.annee) ? student.annee : "1ère année primaire"
  const filiere = getNiveauForAnnee(annee) ?? "Primaire"
  const existing = await prisma.classe.findFirst({
    where: { annee, filiere },
    orderBy: { id: "asc" },
    select: { id: true },
  })
  if (existing) return existing.id
  const created = await prisma.classe.create({
    data: { name: `Absences · ${annee}`, filiere, annee, capacity: 200 },
  })
  return created.id
}

async function ensureDaySlot(classId: number, date: string): Promise<{ id: number; subject: string; classId: number }> {
  const dayOfWeek = monday0FromDate(date)
  const forDay = await prisma.classScheduleSlot.findFirst({
    where: { classId, dayOfWeek },
    orderBy: { startTime: "asc" },
    select: slotSelect,
  })
  if (forDay) return forDay
  const any = await prisma.classScheduleSlot.findFirst({
    where: { classId },
    orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    select: slotSelect,
  })
  if (any) return any
  return prisma.classScheduleSlot.create({
    data: {
      classId,
      dayOfWeek,
      startTime: "08:00",
      endTime: "18:00",
      subject: "Journée",
    },
    select: slotSelect,
  })
}

async function resolveSlotForAbsence(opts: {
  studentId: number
  date: string
  slotId?: number
  classId?: number
}): Promise<SlotResolveOk | SlotResolveErr> {
  if (opts.slotId) {
    const slot = await prisma.classScheduleSlot.findUnique({
      where: { id: opts.slotId },
      select: slotSelect,
    })
    if (!slot) return { ok: false, error: `Créneau #${opts.slotId} introuvable.` }
    return slotWithClasse(slot)
  }

  const student = await prisma.student.findUnique({
    where: { id: opts.studentId },
    select: { classId: true, annee: true, filiere: true },
  })
  if (!student) return { ok: false, error: "Élève introuvable." }

  const classId = opts.classId ?? (await findOrCreateAbsenceClass(student))
  const slot = await ensureDaySlot(classId, opts.date)
  return slotWithClasse(slot)
}

async function execCreateAbsence(args: Record<string, unknown>): Promise<AdminToolResult> {
  const resolved = await resolveStudentFromArgs(args)
  if (resolved.status === "ambiguous") return { success: false, error: resolved.message }
  if (resolved.status !== "resolved") return { success: false, error: resolved.message }

  const dateRaw = str(args.date)
  const date = /^\d{4}-\d{2}-\d{2}$/.test(dateRaw) ? dateRaw : todayISOCasablanca()
  const studentId = resolved.match.id
  const slotRes = await resolveSlotForAbsence({
    studentId,
    date,
    slotId: num(args.slotId),
    classId: num(args.classId),
  })
  if (slotRes.ok === false) {
    return { success: false, error: slotRes.error }
  }
  const slot = slotRes.slot

  const justified = typeof args.justified === "boolean" ? args.justified : undefined
  const absence = await prisma.classAbsence.upsert({
    where: {
      classScheduleSlotId_studentId_date: {
        classScheduleSlotId: slot.id,
        studentId,
        date,
      },
    },
    create: {
      classScheduleSlotId: slot.id,
      studentId,
      date,
      ...(justified !== undefined ? { justified } : {}),
    },
    update: justified !== undefined ? { justified } : {},
    select: { id: true, date: true, justified: true, studentId: true },
  })

  const whereHint = [slotRes.classe.filiere, slotRes.classe.annee].filter(Boolean).join(" → ")
  return {
    success: true,
    data: {
      absence,
      studentName: resolved.match.label,
      subject: slot.subject,
      className: slotRes.classe.name,
      message: `Absence enregistrée pour ${resolved.match.label} le ${date} (${slot.subject}, ${slotRes.classe.name}). Dans Absences, filtrez ${whereHint || slotRes.classe.name}.`,
    },
  }
}

async function execListAbsences(args: Record<string, unknown>): Promise<AdminToolResult> {
  const take = Math.min(80, Math.max(1, num(args.take) || 30))
  const studentId = num(args.studentId)
  const items = await prisma.classAbsence.findMany({
    where: studentId ? { studentId } : undefined,
    orderBy: { date: "desc" },
    take,
    select: {
      id: true,
      date: true,
      justified: true,
      studentId: true,
      student: { select: { firstName: true, lastName: true } },
      slot: { select: { classId: true } },
    },
  })
  return {
    success: true,
    data: {
      items: items.map((a) => ({
        id: a.id,
        date: a.date,
        justified: a.justified,
        studentId: a.studentId,
        studentName: `${a.student.firstName} ${a.student.lastName}`,
        classId: a.slot.classId,
      })),
    },
  }
}

async function execJustifyAbsence(args: Record<string, unknown>): Promise<AdminToolResult> {
  const absenceId = num(args.absenceId)
  if (!absenceId || typeof args.justified !== "boolean") {
    return { success: false, error: "absenceId et justified (boolean) requis" }
  }
  const updated = await prisma.classAbsence.update({
    where: { id: absenceId },
    data: { justified: args.justified },
    select: { id: true, justified: true, date: true, studentId: true },
  })
  return { success: true, data: { absence: updated, message: "Absence mise à jour." } }
}

async function execDeleteAbsence(args: Record<string, unknown>): Promise<AdminToolResult> {
  const absenceId = num(args.absenceId)
  if (!absenceId) return { success: false, error: "absenceId requis" }
  if (args.confirm !== true) return { success: false, error: "confirm=true obligatoire pour supprimer" }
  try {
    await prisma.classAbsence.delete({ where: { id: absenceId } })
    return { success: true, data: { deleted: true, absenceId, message: `Absence #${absenceId} supprimée.` } }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : "Suppression impossible" }
  }
}

async function execListAttestations(args: Record<string, unknown>): Promise<AdminToolResult> {
  const take = Math.min(50, Math.max(1, num(args.take) || 20))
  const status = str(args.status)
  const items = await prisma.attestationRequest.findMany({
    where: status ? { status } : undefined,
    orderBy: { createdAt: "desc" },
    take,
    select: {
      id: true,
      status: true,
      createdAt: true,
      downloadUrl: true,
      student: { select: { id: true, firstName: true, lastName: true, email: true } },
    },
  })
  return { success: true, data: { items } }
}

async function execUpdateAttestation(args: Record<string, unknown>): Promise<AdminToolResult> {
  const attestationId = num(args.attestationId)
  const status = str(args.status)
  if (!attestationId || !["EN_COURS", "TERMINEE", "ANNULEE"].includes(status)) {
    return { success: false, error: "attestationId et status (EN_COURS|TERMINEE|ANNULEE) requis" }
  }
  const updated = await prisma.attestationRequest.update({
    where: { id: attestationId },
    data: { status },
    select: { id: true, status: true, downloadUrl: true },
  })
  return { success: true, data: { attestation: updated, message: `Attestation → ${status}` } }
}

async function execListCalendar(args: Record<string, unknown>): Promise<AdminToolResult> {
  const take = Math.min(50, Math.max(1, num(args.take) || 20))
  const items = await prisma.calendarEvent.findMany({
    orderBy: { date: "asc" },
    take,
    select: {
      id: true,
      title: true,
      date: true,
      type: true,
      category: true,
      description: true,
    },
  })
  return { success: true, data: { items } }
}

async function execCreateCalendar(args: Record<string, unknown>): Promise<AdminToolResult> {
  const title = str(args.title)
  const dateStr = str(args.date)
  const type = str(args.type)
  const category = str(args.category)
  if (!title || !dateStr || !type || !category) {
    return { success: false, error: "title, date, type, category requis" }
  }
  const allowed = ["event", "exam", "inscription", "holiday", "semester", "excursion"]
  if (!allowed.includes(type)) return { success: false, error: `type invalide (${allowed.join("|")})` }
  const event = await prisma.calendarEvent.create({
    data: {
      title,
      date: dateStr,
      type,
      category,
      description: str(args.description) || null,
    },
  })
  return { success: true, data: { event, message: `Événement « ${title} » créé.` } }
}

async function execUpdateCalendar(args: Record<string, unknown>): Promise<AdminToolResult> {
  const eventId = num(args.eventId)
  if (!eventId) return { success: false, error: "eventId requis" }
  const data: Record<string, unknown> = {}
  if (args.title != null) data.title = str(args.title)
  if (args.date != null) data.date = str(args.date)
  if (args.type != null) data.type = str(args.type)
  if (args.category != null) data.category = str(args.category)
  if (args.description != null) data.description = str(args.description) || null
  if (Object.keys(data).length === 0) return { success: false, error: "Aucun champ à mettre à jour" }
  try {
    const event = await prisma.calendarEvent.update({
      where: { id: eventId },
      data,
      select: { id: true, title: true, date: true, type: true, category: true },
    })
    return { success: true, data: { event, message: "Événement mis à jour." } }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : "Mise à jour impossible" }
  }
}

async function execDeleteCalendar(args: Record<string, unknown>): Promise<AdminToolResult> {
  const eventId = num(args.eventId)
  if (!eventId) return { success: false, error: "eventId requis" }
  if (args.confirm !== true) return { success: false, error: "confirm=true obligatoire pour supprimer" }
  try {
    await prisma.calendarEvent.delete({ where: { id: eventId } })
    return { success: true, data: { deleted: true, eventId, message: `Événement #${eventId} supprimé.` } }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : "Suppression impossible" }
  }
}

async function execListPersonnel(args: Record<string, unknown>): Promise<AdminToolResult> {
  const take = Math.min(50, Math.max(1, num(args.take) || 30))
  const role = str(args.role) || undefined
  const items = await prisma.admin.findMany({
    where: role ? { role } : undefined,
    take,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      isActive: true,
      phone: true,
    },
  })
  return { success: true, data: { items } }
}

const PERSONNEL_ROLES = ["SCOLARITE", "PROFESSEUR", "DRIVER"] as const

async function execCreatePersonnel(args: Record<string, unknown>): Promise<AdminToolResult> {
  const firstName = str(args.firstName)
  const lastName = str(args.lastName)
  const email = str(args.email).toLowerCase()
  if (!firstName || !lastName || !email) {
    return { success: false, error: "firstName, lastName et email requis" }
  }
  const roleRaw = str(args.role).toUpperCase() || "PROFESSEUR"
  const role = PERSONNEL_ROLES.includes(roleRaw as (typeof PERSONNEL_ROLES)[number])
    ? roleRaw
    : "PROFESSEUR"
  const passwordWasGenerated = !str(args.password)
  const temporaryPassword = str(args.password) || `Perso${Math.floor(100000 + Math.random() * 900000)}`
  const existing = await prisma.admin.findUnique({ where: { email } })
  if (existing) return { success: false, error: "Un compte avec cet email existe déjà" }
  const hashedPassword = await bcrypt.hash(temporaryPassword, 10)
  const admin = await prisma.admin.create({
    data: {
      firstName,
      lastName,
      email,
      password: hashedPassword,
      role,
      isActive: true,
      ...(str(args.phone) && { phone: str(args.phone) }),
    },
    select: { id: true, email: true, firstName: true, lastName: true, role: true, isActive: true },
  })
  return {
    success: true,
    data: {
      personnel: admin,
      temporaryPassword,
      passwordWasGenerated,
      message: passwordWasGenerated
        ? `Personnel créé. Mot de passe temporaire : ${temporaryPassword}`
        : "Personnel créé.",
    },
  }
}

async function execUpdatePersonnel(args: Record<string, unknown>): Promise<AdminToolResult> {
  const personnelId = num(args.personnelId)
  if (!personnelId) return { success: false, error: "personnelId requis" }
  const existing = await prisma.admin.findUnique({ where: { id: personnelId }, select: { id: true, role: true } })
  if (!existing) return { success: false, error: "Personnel introuvable" }
  const data: Record<string, unknown> = {}
  if (args.firstName != null) data.firstName = str(args.firstName)
  if (args.lastName != null) data.lastName = str(args.lastName)
  if (args.email != null) data.email = str(args.email).toLowerCase()
  if (args.phone != null) data.phone = str(args.phone) || null
  if (typeof args.isActive === "boolean") data.isActive = args.isActive
  if (args.role != null) {
    const roleRaw = str(args.role).toUpperCase()
    if (!PERSONNEL_ROLES.includes(roleRaw as (typeof PERSONNEL_ROLES)[number])) {
      return { success: false, error: "Rôle invalide (SCOLARITE|PROFESSEUR|DRIVER)" }
    }
    data.role = roleRaw
  }
  if (str(args.password).length >= 6) {
    data.password = await bcrypt.hash(str(args.password), 10)
  }
  if (Object.keys(data).length === 0) return { success: false, error: "Aucun champ à mettre à jour" }
  const personnel = await prisma.admin.update({
    where: { id: personnelId },
    data,
    select: { id: true, email: true, firstName: true, lastName: true, role: true, isActive: true },
  })
  return { success: true, data: { personnel, message: "Personnel mis à jour." } }
}

async function execDeletePersonnel(args: Record<string, unknown>): Promise<AdminToolResult> {
  const personnelId = num(args.personnelId)
  if (!personnelId) return { success: false, error: "personnelId requis" }
  if (args.confirm !== true) return { success: false, error: "confirm=true obligatoire pour supprimer" }
  const existing = await prisma.admin.findUnique({
    where: { id: personnelId },
    select: { id: true, role: true, email: true, firstName: true, lastName: true },
  })
  if (!existing) return { success: false, error: "Personnel introuvable" }
  if (existing.role === "SUPER_ADMIN" || existing.role === "ADMIN") {
    return { success: false, error: "Impossible de supprimer un compte administrateur." }
  }
  const personnel = await prisma.admin.update({
    where: { id: personnelId },
    data: { isActive: false },
    select: { id: true, email: true, firstName: true, lastName: true, role: true, isActive: true },
  })
  return {
    success: true,
    data: { personnel, message: `Personnel #${personnelId} désactivé.` },
  }
}

async function execStats(): Promise<AdminToolResult> {
  const [students, totalAtt, pendingAtt, completedAtt, pendingEnroll] = await Promise.all([
    prisma.student.count(),
    prisma.attestationRequest.count(),
    prisma.attestationRequest.count({ where: { status: "EN_COURS" } }),
    prisma.attestationRequest.count({ where: { status: "TERMINEE" } }),
    prisma.studentEnrollmentRequest.count({
      where: { status: ENROLLMENT_STATUS.PENDING, registrationType: "school" },
    }),
  ])
  return {
    success: true,
    data: {
      totalStudents: students,
      totalAttestations: totalAtt,
      pendingAttestations: pendingAtt,
      completedAttestations: completedAtt,
      pendingEnrollments: pendingEnroll,
    },
  }
}

async function execFillRandomGrades(): Promise<AdminToolResult> {
  try {
    const r = await fillRandomGrades()
    return {
      success: true,
      data: {
        ...r,
        message: `Notes aléatoires enregistrées : ${r.saved} notes pour ${r.students} élève(s), ${r.classes} groupe(s), ${r.modules} matière(s).`,
      },
    }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : "Impossible de saisir les notes." }
  }
}

export async function executeActionTool(
  name: string,
  args: Record<string, unknown>,
  ctx?: { adminId?: number },
): Promise<AdminToolResult | null> {
  try {
    switch (name) {
      case "createStudent":
        return await execCreateStudent(args)
      case "updateStudent":
        return await execUpdateStudent(args)
      case "deleteStudent":
        return await execDeleteStudent(args)
      case "listStudents":
        return await execListStudents(args)
      case "getStudent":
        return await execGetStudent(args)
      case "listUnpaidStudents":
        return await execListUnpaid(args)
      case "recordPayment":
        return await execRecordPayment(args, ctx?.adminId)
      case "deletePayment":
        return await execDeletePayment(args)
      case "listPendingEnrollments":
        return await execListPendingEnrollments(args)
      case "approveEnrollment":
        return await execApproveEnrollment(args, ctx?.adminId)
      case "rejectEnrollment":
        return await execRejectEnrollment(args, ctx?.adminId)
      case "listClasses":
        return await execListClasses(args)
      case "createClass":
        return await execCreateClass(args)
      case "updateClass":
        return await execUpdateClass(args)
      case "deleteClass":
        return await execDeleteClass(args)
      case "createAbsence":
        return await execCreateAbsence(args)
      case "listAbsences":
        return await execListAbsences(args)
      case "justifyAbsence":
        return await execJustifyAbsence(args)
      case "deleteAbsence":
        return await execDeleteAbsence(args)
      case "listAttestations":
        return await execListAttestations(args)
      case "updateAttestationStatus":
        return await execUpdateAttestation(args)
      case "listCalendarEvents":
        return await execListCalendar(args)
      case "createCalendarEvent":
        return await execCreateCalendar(args)
      case "updateCalendarEvent":
        return await execUpdateCalendar(args)
      case "deleteCalendarEvent":
        return await execDeleteCalendar(args)
      case "listPersonnel":
        return await execListPersonnel(args)
      case "createPersonnel":
        return await execCreatePersonnel(args)
      case "updatePersonnel":
        return await execUpdatePersonnel(args)
      case "deletePersonnel":
        return await execDeletePersonnel(args)
      case "getAdminStatsSummary":
        return await execStats()
      case "fillRandomGrades":
        return await execFillRandomGrades()
      default:
        return null
    }
  } catch (e) {
    logger.error(`[admin-action] ${name}`, e)
    return { success: false, error: e instanceof Error ? e.message : "Erreur action" }
  }
}
