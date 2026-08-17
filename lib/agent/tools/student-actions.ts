/**
 * Outils Agent IA élève — données de l’élève connecté uniquement (context.userId = studentId).
 */
import { z } from "zod"
import { prisma } from "@/database/db"
import {
  formatGuideForAssistant,
  getPortalGuideForFeature,
  getPortalOverviewText,
  PORTAL_FEATURE_GUIDES,
  resolvePortalFeatureKey,
  type PortalFeatureKey,
} from "@/ai/portal-guides"
import { buildStudentDownloadLinks } from "@/lib/student-download-links"
import { detectDownloadDocumentKind } from "@/lib/agent/download-links"
import { AGENT_PERMISSIONS } from "../permission-engine"
import { registerTool } from "../tool-registry"
import type { AgentToolDefinition } from "../types"

const emptySchema = z.object({})
const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"]

function jsToSchoolDay(jsDay: number): number {
  return jsDay === 0 ? 6 : jsDay - 1
}

function todayISO(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Casablanca" })
}

export function registerStudentTools(): void {
  const profile: AgentToolDefinition = {
    name: "student_get_profile",
    description: "Profil de l’élève connecté (nom, classe, filière).",
    allowedRoles: ["STUDENT"],
    requiredPermissions: [AGENT_PERMISSIONS.STUDENT_READ],
    riskLevel: 0,
    inputSchema: emptySchema,
    async execute(_input, context) {
      const s = await prisma.student.findUnique({
        where: { id: context.userId },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          filiere: true,
          annee: true,
          classe: { select: { name: true } },
        },
      })
      if (!s) throw new Error("Élève introuvable.")
      return {
        id: s.id,
        name: `${s.firstName} ${s.lastName}`.trim(),
        email: s.email,
        filiere: s.filiere,
        annee: s.annee,
        className: s.classe?.name ?? null,
        message: [
          `Profil : **${s.firstName} ${s.lastName}**`,
          `E-mail : ${s.email}`,
          s.classe?.name ? `Classe : ${s.classe.name}` : `Année : ${s.annee}`,
          s.filiere ? `Filière : ${s.filiere}` : null,
        ]
          .filter(Boolean)
          .join("\n"),
      }
    },
  }

  const grades: AgentToolDefinition = {
    name: "student_get_grades",
    description: "Notes validées et moyennes de l’élève connecté.",
    allowedRoles: ["STUDENT"],
    requiredPermissions: [AGENT_PERMISSIONS.STUDENT_GRADES],
    riskLevel: 1,
    inputSchema: emptySchema,
    async execute(_input, context) {
      const rows = await prisma.studentGrade.findMany({
        where: { studentId: context.userId, validatedAt: { not: null } },
        select: { moduleName: true, semester: true, gradeIndex: true, value: true },
        orderBy: [{ moduleName: "asc" }, { semester: "asc" }, { gradeIndex: "asc" }],
      })
      const student = await prisma.student.findUnique({
        where: { id: context.userId },
        select: { annee: true },
      })
      const { computeStudentAverageBySemester } = await import("@/lib/student-average")
      const averages = student?.annee
        ? await computeStudentAverageBySemester(prisma, context.userId, student.annee)
        : { averageS1: null, averageS2: null, averageGlobal: null }

      const byModule = new Map<string, { s1: number[]; s2: number[] }>()
      for (const g of rows) {
        const cur = byModule.get(g.moduleName) ?? { s1: [], s2: [] }
        if (g.semester === 2) cur.s2.push(g.value)
        else cur.s1.push(g.value)
        byModule.set(g.moduleName, cur)
      }
      const modules = [...byModule.entries()].map(([moduleName, data]) => {
        const all = [...data.s1, ...data.s2]
        const avg = all.length ? all.reduce((s, v) => s + v, 0) / all.length : null
        return {
          moduleName,
          semester1: data.s1,
          semester2: data.s2,
          average: avg != null ? Math.round(avg * 100) / 100 : null,
        }
      })

      const lines = modules.map((m) => {
        const s1 = m.semester1.length ? `S1 ${m.semester1.join(", ")}` : ""
        const s2 = m.semester2.length ? `S2 ${m.semester2.join(", ")}` : ""
        const avg = m.average != null ? `moy. ${m.average}` : ""
        return `• **${m.moduleName}** — ${[s1, s2, avg].filter(Boolean).join(" · ")}`
      })
      const footer = [
        averages.averageS1 != null ? `Moyenne S1 : ${averages.averageS1}` : null,
        averages.averageS2 != null ? `Moyenne S2 : ${averages.averageS2}` : null,
        averages.averageGlobal != null ? `Moyenne générale : ${averages.averageGlobal}` : null,
      ].filter(Boolean)

      return {
        modules,
        averageS1: averages.averageS1,
        averageS2: averages.averageS2,
        overallAverage: averages.averageGlobal,
        message:
          modules.length === 0
            ? "Aucune note validée pour le moment."
            : `Vos notes :\n${lines.join("\n")}${footer.length ? `\n\n${footer.join("\n")}` : ""}`,
      }
    },
  }

  const absences: AgentToolDefinition = {
    name: "student_get_absences",
    description: "Absences récentes de l’élève connecté.",
    allowedRoles: ["STUDENT"],
    requiredPermissions: [AGENT_PERMISSIONS.STUDENT_ABSENCES],
    riskLevel: 1,
    inputSchema: z.object({ take: z.number().int().min(1).max(50).optional() }).strict(),
    async execute(input, context) {
      const take = (input as { take?: number }).take ?? 20
      const rows = await prisma.classAbsence.findMany({
        where: { studentId: context.userId },
        orderBy: [{ date: "desc" }, { createdAt: "desc" }],
        take,
        include: {
          slot: { select: { subject: true, startTime: true, endTime: true, dayOfWeek: true } },
        },
      })
      const items = rows.map((a) => ({
        date: a.date,
        subject: a.slot.subject,
        startTime: a.slot.startTime,
        endTime: a.slot.endTime,
        justified: a.justified === true,
      }))
      const lines = rows.map((a) => {
        const day = DAYS[a.slot.dayOfWeek] ?? ""
        const just = a.justified === true ? " · justifiée" : ""
        return `• ${a.date}${day ? ` (${day})` : ""} — ${a.slot.subject} ${a.slot.startTime}–${a.slot.endTime}${just}`
      })
      return {
        count: items.length,
        absences: items,
        message:
          items.length === 0
            ? "Aucune absence enregistrée."
            : `Vos absences (${items.length}) :\n${lines.join("\n")}`,
      }
    },
  }

  const schedule: AgentToolDefinition = {
    name: "student_get_schedule",
    description: "Emploi du temps de la classe de l’élève (aujourd’hui ou semaine).",
    allowedRoles: ["STUDENT"],
    requiredPermissions: [AGENT_PERMISSIONS.STUDENT_SCHEDULE],
    riskLevel: 1,
    inputSchema: z.object({ todayOnly: z.boolean().optional() }).strict(),
    async execute(input, context) {
      const todayOnly = Boolean((input as { todayOnly?: boolean }).todayOnly)
      const student = await prisma.student.findUnique({
        where: { id: context.userId },
        select: { classId: true, classe: { select: { name: true } } },
      })
      if (!student?.classId) {
        return { className: null, slots: [], message: "Aucune classe assignée — emploi du temps indisponible." }
      }
      const day = jsToSchoolDay(new Date().getDay())
      const slots = await prisma.classScheduleSlot.findMany({
        where: {
          classId: student.classId,
          ...(todayOnly ? { dayOfWeek: day } : {}),
        },
        orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
        select: {
          dayOfWeek: true,
          startTime: true,
          endTime: true,
          subject: true,
          room: true,
        },
      })
      const className = student.classe?.name ?? null
      const lines = slots.map((s) => {
        const d = DAYS[s.dayOfWeek] ?? `J${s.dayOfWeek}`
        return `• ${d} ${s.startTime}–${s.endTime} — ${s.subject}${s.room ? ` (${s.room})` : ""}`
      })
      return {
        date: todayISO(),
        className,
        todayOnly,
        slots,
        message:
          slots.length === 0
            ? todayOnly
              ? `Aucun cours aujourd’hui${className ? ` (${className})` : ""}.`
              : `Emploi du temps non publié${className ? ` pour ${className}` : ""}.`
            : `Emploi du temps${className ? ` — ${className}` : ""}${todayOnly ? " (aujourd’hui)" : ""} :\n${lines.join("\n")}`,
      }
    },
  }

  const attestations: AgentToolDefinition = {
    name: "student_get_attestations",
    description: "Statut des demandes d’attestation de l’élève.",
    allowedRoles: ["STUDENT"],
    requiredPermissions: [AGENT_PERMISSIONS.STUDENT_ATTESTATIONS_READ],
    riskLevel: 1,
    inputSchema: emptySchema,
    async execute(_input, context) {
      const rows = await prisma.attestationRequest.findMany({
        where: { studentId: context.userId },
        orderBy: { createdAt: "desc" },
        take: 8,
        select: { id: true, status: true, createdAt: true },
      })
      const lines = rows.map((a) => {
        const date = new Date(a.createdAt).toLocaleDateString("fr-FR")
        return `• #${a.id} — ${a.status} (${date})`
      })
      return {
        count: rows.length,
        items: rows,
        message:
          rows.length === 0
            ? "Vous n’avez pas encore d’attestation. Dites « génère une attestation » pour en demander une."
            : `Vos attestations :\n${lines.join("\n")}`,
      }
    },
  }

  const createAttestation: AgentToolDefinition = {
    name: "student_create_attestation",
    description: "Crée une demande d’attestation de scolarité pour l’élève connecté.",
    allowedRoles: ["STUDENT"],
    requiredPermissions: [AGENT_PERMISSIONS.STUDENT_ATTESTATIONS_WRITE],
    riskLevel: 1,
    inputSchema: emptySchema,
    async execute(_input, context) {
      const created = await prisma.attestationRequest.create({
        data: { studentId: context.userId, status: "EN_COURS", downloadUrl: null },
        select: { id: true, status: true, createdAt: true },
      })
      try {
        const { notifyAllAdmins } = await import("@/lib/notifications/admin-notifications")
        await notifyAllAdmins({
          type: "attestation",
          title: "Nouvelle demande d’attestation",
          message: `Demande #${created.id} créée par un élève.`,
          linkUrl: "/admin/attestations",
          entityType: "attestation",
          entityId: created.id,
        })
      } catch {
        // non bloquant
      }
      return {
        id: created.id,
        status: created.status,
        message: `Demande d’attestation #${created.id} créée (en cours). Vous serez notifié quand le PDF sera prêt.`,
      }
    },
  }

  const downloads: AgentToolDefinition = {
    name: "student_get_download_links",
    description: "Liens PDF directs (bulletin, attestation, emploi du temps) de l’élève.",
    allowedRoles: ["STUDENT"],
    requiredPermissions: [AGENT_PERMISSIONS.STUDENT_DOWNLOADS],
    riskLevel: 1,
    inputSchema: z
      .object({
        documentType: z.enum(["bulletin", "attestation", "emploi", "all"]).optional(),
        queryHint: z.string().max(500).optional(),
      })
      .strict(),
    async execute(input, context) {
      const parsed = input as { documentType?: "bulletin" | "attestation" | "emploi" | "all"; queryHint?: string }
      const kind =
        parsed.documentType ??
        (parsed.queryHint ? detectDownloadDocumentKind(parsed.queryHint) : null) ??
        "all"
      const safeKind = kind === "bulletin" || kind === "attestation" || kind === "emploi" ? kind : "all"
      const { links, message } = await buildStudentDownloadLinks(
        context.userId,
        safeKind,
        context.appOrigin,
      )
      return { documentType: safeKind, links, message }
    },
  }

  const payments: AgentToolDefinition = {
    name: "student_get_payments",
    description: "Historique des paiements de scolarité de l’élève.",
    allowedRoles: ["STUDENT"],
    requiredPermissions: [AGENT_PERMISSIONS.STUDENT_PAYMENTS],
    riskLevel: 1,
    inputSchema: emptySchema,
    async execute(_input, context) {
      const rows = await prisma.studentMonthlyPaymentEntry.findMany({
        where: { studentId: context.userId },
        orderBy: { yearMonth: "desc" },
        take: 12,
        select: { id: true, yearMonth: true, amount: true, paymentMethod: true },
      })
      const lines = rows.map((p) => {
        const amount = Number(p.amount)
        return `• ${p.yearMonth} — ${amount} MAD${p.paymentMethod ? ` (${p.paymentMethod})` : ""}`
      })
      return {
        count: rows.length,
        items: rows,
        message:
          rows.length === 0
            ? "Aucun paiement enregistré pour le moment."
            : `Vos paiements :\n${lines.join("\n")}`,
      }
    },
  }

  const explain: AgentToolDefinition = {
    name: "student_explain_feature",
    description: "Guide de navigation du portail élève (comment / où).",
    allowedRoles: ["STUDENT"],
    requiredPermissions: [AGENT_PERMISSIONS.STUDENT_READ],
    riskLevel: 0,
    inputSchema: z.object({ query: z.string().min(1).max(200) }).strict(),
    async execute(input) {
      const query = (input as { query: string }).query
      const key = resolvePortalFeatureKey(query) ?? "overview"
      const guide = getPortalGuideForFeature(key)
      return { feature: key, message: formatGuideForAssistant(guide) }
    },
  }

  const overview: AgentToolDefinition = {
    name: "student_portal_overview",
    description: "Vue d’ensemble du portail élève BotoSchool.",
    allowedRoles: ["STUDENT"],
    requiredPermissions: [AGENT_PERMISSIONS.STUDENT_READ],
    riskLevel: 0,
    inputSchema: emptySchema,
    async execute() {
      return { message: getPortalOverviewText() }
    },
  }

  const sections: AgentToolDefinition = {
    name: "student_list_sections",
    description: "Liste des rubriques du menu élève.",
    allowedRoles: ["STUDENT"],
    requiredPermissions: [AGENT_PERMISSIONS.STUDENT_READ],
    riskLevel: 0,
    inputSchema: emptySchema,
    async execute() {
      const items = (Object.keys(PORTAL_FEATURE_GUIDES) as PortalFeatureKey[]).map((k) => {
        const g = PORTAL_FEATURE_GUIDES[k]
        return `• ${g.menuLabel}${g.path ? ` — ${g.path}` : ""}`
      })
      return { message: `Rubriques du portail élève :\n${items.join("\n")}` }
    },
  }

  for (const tool of [
    profile,
    grades,
    absences,
    schedule,
    attestations,
    createAttestation,
    downloads,
    payments,
    explain,
    overview,
    sections,
  ]) {
    registerTool(tool)
  }
}
