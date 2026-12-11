/**
 * Registre unique des outils Admin agent — délègue à executeActionTool / guides.
 * Pas de logique métier dupliquée.
 */
import { prisma } from "@/database/db"
import { executeActionTool } from "@/ai/assistant/admin-action-tools"
import { executeAdminTool } from "@/ai/assistant/admin-ai-tools"
import { agentConfig } from "../config"
import { AGENT_PERMISSIONS } from "../permission-engine"
import { registerTool } from "../tool-registry"
import type { AgentContext, AgentToolDefinition, ToolVerification } from "../types"
import * as schemas from "./admin-tool-schemas"
import { enrollStudentInSubject } from "@/lib/subjects/enrollment"

type ToolFlagKey = keyof typeof agentConfig.toolFlags

async function runAction(
  name: string,
  input: Record<string, unknown>,
  context: AgentContext,
): Promise<unknown> {
  const result = await executeActionTool(name, input, { adminId: context.userId })
  if (!result) throw new Error(`Outil inconnu : ${name}`)
  if (!result.success) throw new Error(result.error || `Échec ${name}`)
  return result.data
}

function redactSensitive(data: unknown): unknown {
  if (!data || typeof data !== "object") return data
  const clone = JSON.parse(JSON.stringify(data)) as Record<string, unknown>
  const walk = (o: Record<string, unknown>) => {
    for (const k of Object.keys(o)) {
      if (/password|temporaryPassword/i.test(k) && typeof o[k] === "string") {
        o[k] = "***"
      } else if (o[k] && typeof o[k] === "object" && !Array.isArray(o[k])) {
        walk(o[k] as Record<string, unknown>)
      }
    }
  }
  walk(clone)
  return clone
}

function flagEnabled(flag: ToolFlagKey | undefined): boolean {
  if (!flag) return true
  return Boolean(agentConfig.toolFlags[flag])
}

function def<T>(
  tool: Omit<AgentToolDefinition<T>, "allowedRoles"> & {
    toolFlag?: ToolFlagKey
  },
): AgentToolDefinition<T> {
  return {
    ...tool,
    allowedRoles: ["ADMIN"],
    execute: async (input, ctx) => {
      if (tool.toolFlag && !flagEnabled(tool.toolFlag)) {
        throw new Error(`Outil désactivé (${tool.toolFlag}).`)
      }
      return tool.execute(input, ctx)
    },
  }
}

export function registerAdminActionTools(): void {
  const tools: AgentToolDefinition[] = [
    def({
      name: "createStudent",
      description: "Crée un élève (requis: firstName, lastName, email ; annee optionnelle).",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_STUDENTS_WRITE],
      riskLevel: 3,
      toolFlag: "createStudent",
      inputSchema: schemas.createStudentSchema,
      execute: (input, ctx) => runAction("createStudent", input as unknown as Record<string, unknown>, ctx),
      verify: async (input, output) => {
        const data = output as { student?: { id?: number; email?: string } }
        const id = data?.student?.id
        if (!id) return { ok: false, message: "Création non vérifiable (pas d’id)." }
        const row = await prisma.student.findUnique({ where: { id }, select: { id: true, email: true } })
        if (!row || row.email.toLowerCase() !== String(input.email).toLowerCase()) {
          return { ok: false, message: "Vérification échouée : élève introuvable après création." }
        }
        return { ok: true }
      },
    }),

    def({
      name: "updateStudent",
      description: "Modifie un élève existant (studentId + champs).",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_STUDENTS_WRITE],
      riskLevel: 3,
      toolFlag: "updateStudent",
      inputSchema: schemas.updateStudentSchema,
      execute: (input, ctx) => runAction("updateStudent", input as unknown as Record<string, unknown>, ctx),
      verify: async (input) => {
        const row = await prisma.student.findUnique({
          where: { id: input.studentId },
          select: { id: true },
        })
        return row
          ? { ok: true }
          : { ok: false, message: "Vérification échouée : élève introuvable après mise à jour." }
      },
    }),

    def({
      name: "deleteStudent",
      description: "Supprime définitivement un élève (confirmation serveur obligatoire).",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_STUDENTS_DELETE],
      riskLevel: 4,
      toolFlag: "deleteStudent",
      inputSchema: schemas.deleteStudentSchema,
      execute: async (input, ctx) => {
        if (input.confirm !== true) {
          throw new Error("Confirmation serveur requise (confirm=true via /api/agent/confirm).")
        }
        return runAction("deleteStudent", { ...input, confirm: true }, ctx)
      },
      verify: async (input, output) => {
        const id =
          input.studentId ??
          (output as { deleted?: { id?: number } } | undefined)?.deleted?.id
        if (!id) return { ok: true }
        const row = await prisma.student.findUnique({ where: { id }, select: { id: true } })
        return row
          ? { ok: false, message: "Vérification échouée : l’élève existe encore." }
          : { ok: true }
      },
    }),

    def({
      name: "listStudents",
      description: "Liste / recherche des élèves.",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_STUDENTS_READ],
      riskLevel: 1,
      inputSchema: schemas.listStudentsSchema,
      execute: (input, ctx) => runAction("listStudents", input as unknown as Record<string, unknown>, ctx),
    }),

    def({
      name: "getStudent",
      description: "Détail élève par id ou email.",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_STUDENTS_READ],
      riskLevel: 1,
      inputSchema: schemas.getStudentSchema,
      execute: (input, ctx) => runAction("getStudent", input as unknown as Record<string, unknown>, ctx),
    }),

    def({
      name: "listUnpaidStudents",
      description: "Élèves sans paiement mensuel (yearMonth AAAA-MM).",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_PAYMENTS_READ],
      riskLevel: 1,
      inputSchema: schemas.listUnpaidStudentsSchema,
      execute: (input, ctx) => runAction("listUnpaidStudents", input as unknown as Record<string, unknown>, ctx),
    }),

    def({
      name: "recordPayment",
      description: "Enregistre un paiement mensuel (studentId, amount).",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_PAYMENTS_WRITE],
      riskLevel: 3,
      toolFlag: "recordPayment",
      inputSchema: schemas.recordPaymentSchema,
      execute: (input, ctx) => runAction("recordPayment", input as unknown as Record<string, unknown>, ctx),
      verify: async (input, output) => {
        const data = output as { entry?: { id?: number } }
        const id = data?.entry?.id
        if (!id) return { ok: false, message: "Paiement non vérifiable (pas d’id)." }
        const row = await prisma.studentMonthlyPaymentEntry.findUnique({
          where: { id },
          select: { id: true, studentId: true, amount: true },
        })
        if (!row || (input.studentId != null && row.studentId !== input.studentId)) {
          return { ok: false, message: "Vérification échouée : paiement introuvable." }
        }
        return { ok: true }
      },
    }),

    def({
      name: "deletePayment",
      description: "Supprime un paiement mensuel (confirmation serveur obligatoire).",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_PAYMENTS_WRITE],
      riskLevel: 3,
      toolFlag: "deletePayment",
      inputSchema: schemas.deletePaymentSchema,
      execute: async (input, ctx) => {
        if (input.confirm !== true) {
          throw new Error("Confirmation serveur requise (confirm=true via /api/agent/confirm).")
        }
        return runAction("deletePayment", { paymentId: input.paymentId, confirm: true }, ctx)
      },
      verify: async (input) => {
        const row = await prisma.studentMonthlyPaymentEntry.findUnique({
          where: { id: input.paymentId },
          select: { id: true },
        })
        return row
          ? { ok: false, message: "Vérification échouée : le paiement existe encore." }
          : { ok: true }
      },
    }),

    def({
      name: "listPendingEnrollments",
      description: "Demandes d’inscription en attente.",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_ENROLLMENT_READ],
      riskLevel: 1,
      inputSchema: schemas.listPendingEnrollmentsSchema,
      execute: (input, ctx) =>
        runAction("listPendingEnrollments", input as unknown as Record<string, unknown>, ctx),
    }),

    def({
      name: "approveEnrollment",
      description: "Approuve une inscription et crée le compte élève.",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_ENROLLMENT_WRITE],
      riskLevel: 3,
      toolFlag: "approveEnrollment",
      inputSchema: schemas.approveEnrollmentSchema,
      execute: (input, ctx) =>
        runAction("approveEnrollment", input as unknown as Record<string, unknown>, ctx),
      verify: async (input) => {
        const row = await prisma.studentEnrollmentRequest.findUnique({
          where: { id: input.enrollmentId },
          select: { status: true, createdStudentId: true },
        })
        if (!row || row.status !== "APPROVED" || !row.createdStudentId) {
          return { ok: false, message: "Vérification échouée : inscription non approuvée." }
        }
        return { ok: true }
      },
    }),

    def({
      name: "rejectEnrollment",
      description: "Refuse une demande d’inscription.",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_ENROLLMENT_WRITE],
      riskLevel: 3,
      toolFlag: "rejectEnrollment",
      inputSchema: schemas.rejectEnrollmentSchema,
      execute: (input, ctx) =>
        runAction("rejectEnrollment", input as unknown as Record<string, unknown>, ctx),
      verify: async (input) => {
        const row = await prisma.studentEnrollmentRequest.findUnique({
          where: { id: input.enrollmentId },
          select: { status: true },
        })
        return row?.status === "REJECTED"
          ? { ok: true }
          : { ok: false, message: "Vérification échouée : statut non REFUSÉ." }
      },
    }),

    def({
      name: "enrollStudentSubject",
      description:
        "Inscrit un élève à une seule matière pour la période scolaire, sans inscrire les autres matières. Requis : studentId, subjectId. classId optionnel (groupe de cette matière).",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_ENROLLMENT_WRITE],
      riskLevel: 3,
      inputSchema: schemas.enrollStudentSubjectSchema,
      execute: async (input) => {
        if (input.studentId == null || input.subjectId == null) {
          throw new Error("studentId et subjectId sont requis.")
        }
        return enrollStudentInSubject({
          studentId: input.studentId,
          subjectId: input.subjectId,
          classId: input.classId,
          schoolYear: input.schoolYear,
        })
      },
      verify: async (input) => {
        const row = await prisma.studentSubjectEnrollment.findFirst({
          where: {
            studentId: input.studentId,
            subjectId: input.subjectId,
            status: "ACTIVE",
            ...(input.schoolYear ? { schoolYear: input.schoolYear } : {}),
          },
          select: { id: true },
        })
        return row
          ? { ok: true }
          : { ok: false, message: "Vérification échouée : inscription matière absente." }
      },
    }),

    def({
      name: "listClasses",
      description: "Liste les groupes avec effectifs.",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_READ],
      riskLevel: 1,
      inputSchema: schemas.listClassesSchema,
      execute: (input, ctx) => runAction("listClasses", input as unknown as Record<string, unknown>, ctx),
    }),

    def({
      name: "createClass",
      description: "Crée un groupe (filiere / annee / capacity).",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_CLASSES_WRITE],
      riskLevel: 2,
      toolFlag: "createClass",
      inputSchema: schemas.createClassSchema,
      execute: (input, ctx) => runAction("createClass", input as unknown as Record<string, unknown>, ctx),
      verify: async (_input, output) => {
        const id = (output as { classe?: { id?: number } })?.classe?.id
        if (!id) return { ok: false, message: "Groupe non vérifiable." }
        const row = await prisma.classe.findUnique({ where: { id }, select: { id: true } })
        return row ? { ok: true } : { ok: false, message: "Vérification échouée : groupe absent." }
      },
    }),

    def({
      name: "updateClass",
      description: "Modifie un groupe (classId + champs).",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_CLASSES_WRITE],
      riskLevel: 2,
      toolFlag: "updateClass",
      inputSchema: schemas.updateClassSchema,
      execute: (input, ctx) => runAction("updateClass", input as unknown as Record<string, unknown>, ctx),
      verify: async (input) => {
        const row = await prisma.classe.findUnique({ where: { id: input.classId }, select: { id: true } })
        return row ? { ok: true } : { ok: false, message: "Vérification échouée : groupe introuvable." }
      },
    }),

    def({
      name: "deleteClass",
      description: "Supprime un groupe (confirmation serveur obligatoire).",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_CLASSES_WRITE],
      riskLevel: 4,
      toolFlag: "deleteClass",
      inputSchema: schemas.deleteClassSchema,
      execute: async (input, ctx) => {
        if (input.confirm !== true) {
          throw new Error("Confirmation serveur requise (confirm=true via /api/agent/confirm).")
        }
        return runAction("deleteClass", { classId: input.classId, confirm: true }, ctx)
      },
      verify: async (input) => {
        const row = await prisma.classe.findUnique({ where: { id: input.classId }, select: { id: true } })
        return row
          ? { ok: false, message: "Vérification échouée : le groupe existe encore." }
          : { ok: true }
      },
    }),

    def({
      name: "createAbsence",
      description: "Enregistre une absence (élève par nom/email, date optionnelle).",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_ABSENCES_WRITE],
      riskLevel: 2,
      toolFlag: "createAbsence",
      inputSchema: schemas.createAbsenceSchema,
      execute: (input, ctx) => runAction("createAbsence", input as unknown as Record<string, unknown>, ctx),
      verify: async (_input, output) => {
        const data = output as { absence?: { id?: number } }
        const id = data?.absence?.id
        if (!id) return { ok: false, message: "Absence non vérifiable (pas d’id)." }
        const row = await prisma.classAbsence.findUnique({ where: { id }, select: { id: true } })
        return row ? { ok: true } : { ok: false, message: "Vérification échouée : absence introuvable." }
      },
    }),

    def({
      name: "listAbsences",
      description: "Liste les absences récentes.",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_ABSENCES_READ],
      riskLevel: 1,
      inputSchema: schemas.listAbsencesSchema,
      execute: (input, ctx) => runAction("listAbsences", input as unknown as Record<string, unknown>, ctx),
    }),

    def({
      name: "justifyAbsence",
      description: "Marque une absence justifiée ou non.",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_ABSENCES_WRITE],
      riskLevel: 2,
      toolFlag: "justifyAbsence",
      inputSchema: schemas.justifyAbsenceSchema,
      execute: (input, ctx) => runAction("justifyAbsence", input as unknown as Record<string, unknown>, ctx),
      verify: async (input) => {
        const row = await prisma.classAbsence.findUnique({
          where: { id: input.absenceId },
          select: { justified: true },
        })
        return row?.justified === input.justified
          ? { ok: true }
          : { ok: false, message: "Vérification échouée : justified non mis à jour." }
      },
    }),

    def({
      name: "deleteAbsence",
      description: "Supprime une absence (confirmation serveur obligatoire).",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_ABSENCES_WRITE],
      riskLevel: 3,
      toolFlag: "deleteAbsence",
      inputSchema: schemas.deleteAbsenceSchema,
      execute: async (input, ctx) => {
        if (input.confirm !== true) {
          throw new Error("Confirmation serveur requise (confirm=true via /api/agent/confirm).")
        }
        return runAction("deleteAbsence", { absenceId: input.absenceId, confirm: true }, ctx)
      },
      verify: async (input) => {
        const row = await prisma.classAbsence.findUnique({ where: { id: input.absenceId }, select: { id: true } })
        return row
          ? { ok: false, message: "Vérification échouée : l’absence existe encore." }
          : { ok: true }
      },
    }),

    def({
      name: "listAttestations",
      description: "Liste des demandes d’attestation.",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_READ],
      riskLevel: 1,
      inputSchema: schemas.listAttestationsSchema,
      execute: (input, ctx) =>
        runAction("listAttestations", input as unknown as Record<string, unknown>, ctx),
    }),

    def({
      name: "updateAttestationStatus",
      description: "Change le statut d’une attestation.",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_ATTESTATIONS_WRITE],
      riskLevel: 2,
      toolFlag: "updateAttestation",
      inputSchema: schemas.updateAttestationStatusSchema,
      execute: (input, ctx) =>
        runAction("updateAttestationStatus", input as unknown as Record<string, unknown>, ctx),
      verify: async (input) => {
        const row = await prisma.attestationRequest.findUnique({
          where: { id: input.attestationId },
          select: { status: true },
        })
        return row?.status === input.status
          ? { ok: true }
          : { ok: false, message: "Vérification échouée : statut inchangé." }
      },
    }),

    def({
      name: "listCalendarEvents",
      description: "Événements calendrier.",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_CALENDAR_READ],
      riskLevel: 1,
      inputSchema: schemas.listCalendarEventsSchema,
      execute: (input, ctx) =>
        runAction("listCalendarEvents", input as unknown as Record<string, unknown>, ctx),
    }),

    def({
      name: "createCalendarEvent",
      description: "Crée un événement calendrier.",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_CALENDAR_WRITE],
      riskLevel: 2,
      toolFlag: "createCalendarEvent",
      inputSchema: schemas.createCalendarEventSchema,
      execute: (input, ctx) =>
        runAction("createCalendarEvent", input as unknown as Record<string, unknown>, ctx),
      verify: async (_input, output) => {
        const id = (output as { event?: { id?: number } })?.event?.id
        if (!id) return { ok: false, message: "Événement non vérifiable." }
        const row = await prisma.calendarEvent.findUnique({ where: { id }, select: { id: true } })
        return row ? { ok: true } : { ok: false, message: "Vérification échouée." }
      },
    }),

    def({
      name: "updateCalendarEvent",
      description: "Modifie un événement calendrier (eventId + champs).",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_CALENDAR_WRITE],
      riskLevel: 2,
      toolFlag: "updateCalendarEvent",
      inputSchema: schemas.updateCalendarEventSchema,
      execute: (input, ctx) =>
        runAction("updateCalendarEvent", input as unknown as Record<string, unknown>, ctx),
      verify: async (input) => {
        const row = await prisma.calendarEvent.findUnique({ where: { id: input.eventId }, select: { id: true } })
        return row ? { ok: true } : { ok: false, message: "Vérification échouée : événement introuvable." }
      },
    }),

    def({
      name: "deleteCalendarEvent",
      description: "Supprime un événement calendrier (confirmation serveur obligatoire).",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_CALENDAR_WRITE],
      riskLevel: 3,
      toolFlag: "deleteCalendarEvent",
      inputSchema: schemas.deleteCalendarEventSchema,
      execute: async (input, ctx) => {
        if (input.confirm !== true) {
          throw new Error("Confirmation serveur requise (confirm=true via /api/agent/confirm).")
        }
        return runAction("deleteCalendarEvent", { eventId: input.eventId, confirm: true }, ctx)
      },
      verify: async (input) => {
        const row = await prisma.calendarEvent.findUnique({ where: { id: input.eventId }, select: { id: true } })
        return row
          ? { ok: false, message: "Vérification échouée : l’événement existe encore." }
          : { ok: true }
      },
    }),

    def({
      name: "listPersonnel",
      description: "Liste le personnel (réservé SUPER_ADMIN / ADMIN).",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_PERSONNEL_READ],
      riskLevel: 1,
      inputSchema: schemas.listPersonnelSchema,
      execute: async (input, ctx) => {
        const role = (ctx.adminRole || "").toUpperCase()
        if (role === "SCOLARITE") {
          throw new Error("Ressource introuvable ou inaccessible.")
        }
        return runAction("listPersonnel", input as unknown as Record<string, unknown>, ctx)
      },
    }),

    def({
      name: "createPersonnel",
      description: "Crée un membre du personnel (firstName, lastName, email).",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_PERSONNEL_WRITE],
      riskLevel: 3,
      toolFlag: "createPersonnel",
      inputSchema: schemas.createPersonnelSchema,
      execute: (input, ctx) =>
        runAction("createPersonnel", input as unknown as Record<string, unknown>, ctx),
      verify: async (input, output) => {
        const id = (output as { personnel?: { id?: number; email?: string } })?.personnel?.id
        if (!id) return { ok: false, message: "Création non vérifiable." }
        const row = await prisma.admin.findUnique({ where: { id }, select: { email: true } })
        if (!row || row.email.toLowerCase() !== String(input.email).toLowerCase()) {
          return { ok: false, message: "Vérification échouée : personnel introuvable." }
        }
        return { ok: true }
      },
    }),

    def({
      name: "updatePersonnel",
      description: "Modifie un membre du personnel (personnelId + champs).",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_PERSONNEL_WRITE],
      riskLevel: 3,
      toolFlag: "updatePersonnel",
      inputSchema: schemas.updatePersonnelSchema,
      execute: (input, ctx) =>
        runAction("updatePersonnel", input as unknown as Record<string, unknown>, ctx),
      verify: async (input) => {
        const row = await prisma.admin.findUnique({ where: { id: input.personnelId }, select: { id: true } })
        return row ? { ok: true } : { ok: false, message: "Vérification échouée : personnel introuvable." }
      },
    }),

    def({
      name: "deletePersonnel",
      description: "Désactive un membre du personnel (confirmation serveur obligatoire).",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_PERSONNEL_WRITE],
      riskLevel: 4,
      toolFlag: "deletePersonnel",
      inputSchema: schemas.deletePersonnelSchema,
      execute: async (input, ctx) => {
        if (input.confirm !== true) {
          throw new Error("Confirmation serveur requise (confirm=true via /api/agent/confirm).")
        }
        return runAction("deletePersonnel", { personnelId: input.personnelId, confirm: true }, ctx)
      },
      verify: async (input) => {
        const row = await prisma.admin.findUnique({
          where: { id: input.personnelId },
          select: { isActive: true },
        })
        return row?.isActive === false
          ? { ok: true }
          : { ok: false, message: "Vérification échouée : le personnel est encore actif." }
      },
    }),

    def({
      name: "getAdminStatsSummary",
      description: "KPI dashboard (élèves, attestations, inscriptions).",
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_STATS],
      riskLevel: 1,
      inputSchema: schemas.getAdminStatsSummarySchema,
      execute: (_input, ctx) => runAction("getAdminStatsSummary", {}, ctx),
    }),

    // Guides (risk 0)
    {
      name: "explainAdminFeature",
      description: "Explique une rubrique du panneau (comment / où).",
      allowedRoles: ["ADMIN"],
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_READ],
      riskLevel: 0,
      inputSchema: schemas.explainAdminFeatureSchema,
      execute: async (input) => {
        const r = await executeAdminTool({
          name: "explainAdminFeature",
          arguments: input as unknown as Record<string, unknown>,
        })
        if (!r.success) throw new Error(r.error || "Guide indisponible")
        return r.data
      },
    },
    {
      name: "getAdminPortalOverview",
      description: "Vue d’ensemble du panneau admin.",
      allowedRoles: ["ADMIN"],
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_READ],
      riskLevel: 0,
      inputSchema: schemas.emptyGuideSchema,
      execute: async () => {
        const r = await executeAdminTool({ name: "getAdminPortalOverview", arguments: {} })
        if (!r.success) throw new Error(r.error || "Guide indisponible")
        return r.data
      },
    },
    {
      name: "listAdminSections",
      description: "Liste des sections du menu admin.",
      allowedRoles: ["ADMIN"],
      requiredPermissions: [AGENT_PERMISSIONS.ADMIN_READ],
      riskLevel: 0,
      inputSchema: schemas.emptyGuideSchema,
      execute: async () => {
        const r = await executeAdminTool({ name: "listAdminSections", arguments: {} })
        if (!r.success) throw new Error(r.error || "Guide indisponible")
        return r.data
      },
    },
  ]

  for (const t of tools) {
    // Wrap execute to never log passwords — return data may still include temp password for admin reply only
    const original = t.execute
    t.execute = async (input, ctx) => {
      const out = await original(input, ctx)
      void redactSensitive
      return out
    }
    registerTool(t)
  }
}

/** Liste canonique des outils admin (actions + 3 guides). */
export const ADMIN_AGENT_TOOL_NAMES = [
  "createStudent",
  "updateStudent",
  "deleteStudent",
  "listStudents",
  "getStudent",
  "listUnpaidStudents",
  "recordPayment",
  "deletePayment",
  "listPendingEnrollments",
  "approveEnrollment",
  "rejectEnrollment",
  "enrollStudentSubject",
  "listClasses",
  "createClass",
  "updateClass",
  "deleteClass",
  "createAbsence",
  "listAbsences",
  "justifyAbsence",
  "deleteAbsence",
  "listAttestations",
  "updateAttestationStatus",
  "listCalendarEvents",
  "createCalendarEvent",
  "updateCalendarEvent",
  "deleteCalendarEvent",
  "listPersonnel",
  "createPersonnel",
  "updatePersonnel",
  "deletePersonnel",
  "getAdminStatsSummary",
  "explainAdminFeature",
  "getAdminPortalOverview",
  "listAdminSections",
  "getDownloadLinks",
  "generateClassSchedule",
] as const

export type { ToolVerification }
