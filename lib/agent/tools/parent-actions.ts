/**
 * Outils Agent IA parent — uniquement les enfants rattachés (context.userId = parentId).
 */
import { z } from "zod"
import { prisma } from "@/database/db"
import { PARENT_DASHBOARD_NAV } from "@/lib/parent-dashboard-nav"
import { notifyAllAdmins } from "@/lib/notifications/admin-notifications"
import {
  detectDownloadDocumentKind,
  formatDownloadLinksForUser,
  type DownloadLinkItem,
} from "@/lib/agent/download-links"
import { AGENT_PERMISSIONS } from "../permission-engine"
import { registerTool } from "../tool-registry"
import type { AgentToolDefinition } from "../types"

const emptySchema = z.object({})
const optionalChildSchema = z.object({ studentId: z.number().int().positive().optional() }).strict()
const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"]

function jsToSchoolDay(jsDay: number): number {
  return jsDay === 0 ? 6 : jsDay - 1
}

type ParentChild = {
  id: number
  firstName: string
  lastName: string
  email: string
  filiere: string
  annee: string
  classId: number | null
  classe: { id: number; name: string } | null
}

function childLabel(s: { firstName: string; lastName: string }): string {
  return `${s.firstName} ${s.lastName}`.trim()
}

async function childrenOfParent(parentId: number, studentId?: number): Promise<ParentChild[]> {
  const children = await prisma.student.findMany({
    where: studentId ? { id: studentId, parentId } : { parentId },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      filiere: true,
      annee: true,
      classId: true,
      classe: { select: { id: true, name: true } },
    },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  })
  if (studentId && children.length === 0) {
    throw new Error("Enfant introuvable ou non rattaché à votre compte.")
  }
  return children
}

export function registerParentTools(): void {
  const children: AgentToolDefinition = {
    name: "parent_get_children",
    description: "Liste des enfants rattachés au parent connecté.",
    allowedRoles: ["PARENT"],
    requiredPermissions: [AGENT_PERMISSIONS.PARENT_READ],
    riskLevel: 0,
    inputSchema: emptySchema,
    async execute(_input, context) {
      const rows = await childrenOfParent(context.userId)
      const lines = rows.map((s) => {
        const cls = s.classe?.name ?? s.annee ?? "classe n/d"
        return `• **${childLabel(s)}** — ${cls}${s.filiere ? ` · ${s.filiere}` : ""}`
      })
      return {
        count: rows.length,
        children: rows.map((s) => ({
          id: s.id,
          name: childLabel(s),
          className: s.classe?.name ?? null,
          annee: s.annee,
          filiere: s.filiere,
        })),
        message:
          rows.length === 0
            ? "Aucun enfant n’est rattaché à votre compte."
            : `Vos enfants :\n${lines.join("\n")}`,
      }
    },
  }

  const grades: AgentToolDefinition = {
    name: "parent_get_grades",
    description: "Notes validées des enfants du parent (optionnellement un enfant).",
    allowedRoles: ["PARENT"],
    requiredPermissions: [AGENT_PERMISSIONS.PARENT_GRADES],
    riskLevel: 1,
    inputSchema: optionalChildSchema,
    async execute(input, context) {
      const studentId = (input as { studentId?: number }).studentId
      const kids = await childrenOfParent(context.userId, studentId)
      if (kids.length === 0) {
        return { children: [], message: "Aucun enfant rattaché — pas de notes à afficher." }
      }
      const gradeRows = await prisma.studentGrade.findMany({
        where: { studentId: { in: kids.map((s) => s.id) }, validatedAt: { not: null } },
        select: { studentId: true, moduleName: true, gradeIndex: true, value: true },
        orderBy: [{ moduleName: "asc" }, { gradeIndex: "asc" }],
      })
      const byStudent = new Map<number, Map<string, number[]>>()
      for (const g of gradeRows) {
        const mods = byStudent.get(g.studentId) ?? new Map<string, number[]>()
        const arr = mods.get(g.moduleName) ?? []
        arr.push(g.value)
        mods.set(g.moduleName, arr)
        byStudent.set(g.studentId, mods)
      }
      const blocks = kids.map((s) => {
        const mods = [...(byStudent.get(s.id)?.entries() ?? [])].map(([moduleName, values]) => {
          const average = values.length ? values.reduce((a, v) => a + v, 0) / values.length : 0
          return {
            moduleName,
            grades: values,
            average: Math.round(average * 100) / 100,
          }
        })
        const overallAverage =
          mods.length > 0
            ? Math.round((mods.reduce((a, m) => a + m.average, 0) / mods.length) * 100) / 100
            : null
        const lines =
          mods.length === 0
            ? ["  Aucune note validée."]
            : mods.map((m) => `  • **${m.moduleName}** — ${m.grades.join(", ")} (moy. ${m.average})`)
        const footer = overallAverage != null ? `\n  Moyenne générale : ${overallAverage}` : ""
        return {
          studentId: s.id,
          name: childLabel(s),
          modules: mods,
          overallAverage,
          text: `**${childLabel(s)}**\n${lines.join("\n")}${footer}`,
        }
      })
      return {
        children: blocks,
        message: `Notes de vos enfants :\n\n${blocks.map((b) => b.text).join("\n\n")}`,
      }
    },
  }

  const absences: AgentToolDefinition = {
    name: "parent_get_absences",
    description: "Absences récentes des enfants du parent.",
    allowedRoles: ["PARENT"],
    requiredPermissions: [AGENT_PERMISSIONS.PARENT_ABSENCES],
    riskLevel: 1,
    inputSchema: z
      .object({
        studentId: z.number().int().positive().optional(),
        take: z.number().int().min(1).max(50).optional(),
      })
      .strict(),
    async execute(input, context) {
      const parsed = input as { studentId?: number; take?: number }
      const kids = await childrenOfParent(context.userId, parsed.studentId)
      if (kids.length === 0) {
        return { absences: [], message: "Aucun enfant rattaché — pas d’absences." }
      }
      const take = parsed.take ?? 20
      const rows = await prisma.classAbsence.findMany({
        where: { studentId: { in: kids.map((s) => s.id) } },
        orderBy: [{ date: "desc" }, { createdAt: "desc" }],
        take,
        include: {
          slot: { select: { subject: true, startTime: true, endTime: true, dayOfWeek: true } },
          student: { select: { firstName: true, lastName: true } },
        },
      })
      const lines = rows.map((a) => {
        const day = DAYS[a.slot.dayOfWeek] ?? ""
        const just = a.justified === true ? " · justifiée" : ""
        return `• ${childLabel(a.student)} — ${a.date}${day ? ` (${day})` : ""} — ${a.slot.subject} ${a.slot.startTime}–${a.slot.endTime}${just}`
      })
      return {
        count: rows.length,
        absences: rows.map((a) => ({
          studentName: childLabel(a.student),
          date: a.date,
          subject: a.slot.subject,
          justified: a.justified === true,
        })),
        message:
          rows.length === 0
            ? "Aucune absence enregistrée pour vos enfants."
            : `Absences (${rows.length}) :\n${lines.join("\n")}`,
      }
    },
  }

  const schedule: AgentToolDefinition = {
    name: "parent_get_schedule",
    description: "Emploi du temps des classes des enfants (aujourd’hui ou semaine).",
    allowedRoles: ["PARENT"],
    requiredPermissions: [AGENT_PERMISSIONS.PARENT_SCHEDULE],
    riskLevel: 1,
    inputSchema: z
      .object({
        studentId: z.number().int().positive().optional(),
        todayOnly: z.boolean().optional(),
      })
      .strict(),
    async execute(input, context) {
      const parsed = input as { studentId?: number; todayOnly?: boolean }
      const kids = await childrenOfParent(context.userId, parsed.studentId)
      if (kids.length === 0) {
        return { slots: [], message: "Aucun enfant rattaché — emploi du temps indisponible." }
      }
      const todayOnly = Boolean(parsed.todayOnly)
      const day = jsToSchoolDay(new Date().getDay())
      const blocks: string[] = []
      for (const s of kids) {
        if (!s.classId) {
          blocks.push(`**${childLabel(s)}** — aucune classe assignée.`)
          continue
        }
        const slots = await prisma.classScheduleSlot.findMany({
          where: {
            classId: s.classId,
            ...(todayOnly ? { dayOfWeek: day } : {}),
          },
          orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
          select: { dayOfWeek: true, startTime: true, endTime: true, subject: true, room: true },
        })
        const className = s.classe?.name ?? ""
        if (slots.length === 0) {
          blocks.push(
            `**${childLabel(s)}**${className ? ` (${className})` : ""} — ${
              todayOnly ? "aucun cours aujourd’hui." : "emploi du temps non publié."
            }`,
          )
          continue
        }
        const lines = slots.map((slot) => {
          const d = DAYS[slot.dayOfWeek] ?? `J${slot.dayOfWeek}`
          return `  • ${d} ${slot.startTime}–${slot.endTime} — ${slot.subject}${slot.room ? ` (${slot.room})` : ""}`
        })
        blocks.push(
          `**${childLabel(s)}**${className ? ` — ${className}` : ""}${todayOnly ? " (aujourd’hui)" : ""} :\n${lines.join("\n")}`,
        )
      }
      return { message: `Emploi du temps :\n\n${blocks.join("\n\n")}` }
    },
  }

  const downloads: AgentToolDefinition = {
    name: "parent_get_download_links",
    description: "Liens PDF bulletin des enfants du parent.",
    allowedRoles: ["PARENT"],
    requiredPermissions: [AGENT_PERMISSIONS.PARENT_DOWNLOADS],
    riskLevel: 1,
    inputSchema: z
      .object({
        studentId: z.number().int().positive().optional(),
        documentType: z.enum(["bulletin", "attestation", "emploi", "all"]).optional(),
        queryHint: z.string().max(500).optional(),
      })
      .strict(),
    async execute(input, context) {
      const parsed = input as {
        studentId?: number
        documentType?: "bulletin" | "attestation" | "emploi" | "all"
        queryHint?: string
      }
      const kind =
        parsed.documentType ??
        (parsed.queryHint ? detectDownloadDocumentKind(parsed.queryHint) : null) ??
        "bulletin"
      const kids = await childrenOfParent(context.userId, parsed.studentId)
      if (kids.length === 0) {
        return { links: [], message: "Aucun enfant rattaché — pas de bulletin à télécharger." }
      }
      if (kind === "emploi") {
        return {
          links: [],
          message:
            "Le PDF emploi du temps n’est pas disponible dans l’espace parent. Demandez « emploi du temps » pour le consulter.",
        }
      }
      if (kind === "attestation") {
        return {
          links: [],
          message:
            "Les attestations se demandent depuis le compte élève. Vous pouvez télécharger le bulletin PDF ici.",
        }
      }
      const links: DownloadLinkItem[] = []
      for (const s of kids) {
        const grades = await prisma.studentGrade.count({
          where: { studentId: s.id, validatedAt: { not: null } },
        })
        links.push({
          label: `Bulletin PDF — ${childLabel(s)}`,
          url: `/api/parent/bulletin/pdf?studentId=${s.id}`,
          available: grades > 0,
          directFile: true,
          note: grades > 0 ? undefined : "Aucune note validée pour le moment.",
        })
      }
      const intro = links.some((l) => l.available)
        ? "Voici les bulletins PDF de vos enfants :"
        : "Voici ce qui est disponible :"
      return {
        documentType: "bulletin",
        links,
        message: formatDownloadLinksForUser(links, intro, context.appOrigin),
      }
    },
  }

  const messages: AgentToolDefinition = {
    name: "parent_get_messages",
    description: "Messages de classe envoyés aux enfants du parent.",
    allowedRoles: ["PARENT"],
    requiredPermissions: [AGENT_PERMISSIONS.PARENT_MESSAGES],
    riskLevel: 1,
    inputSchema: emptySchema,
    async execute(_input, context) {
      const kids = await childrenOfParent(context.userId)
      const classIds = [...new Set(kids.map((s) => s.classId).filter((id): id is number => id != null))]
      if (classIds.length === 0) {
        return { messages: [], message: "Aucune classe assignée — pas de messages." }
      }
      const rows = await prisma.classMessage.findMany({
        where: { classId: { in: classIds } },
        orderBy: { createdAt: "desc" },
        take: 15,
        include: {
          admin: { select: { firstName: true, lastName: true } },
          classe: { select: { name: true } },
        },
      })
      const lines = rows.map((m) => {
        const sender = m.admin
          ? `${m.admin.firstName ?? ""} ${m.admin.lastName ?? ""}`.trim() || "Administration"
          : "Administration"
        const date = new Date(m.createdAt).toLocaleDateString("fr-FR")
        return `• ${m.classe?.name ?? "Classe"} (${date}) — ${sender} : ${m.text.slice(0, 180)}`
      })
      return {
        count: rows.length,
        message:
          rows.length === 0
            ? "Aucun message de classe pour le moment."
            : `Messages de classe (${rows.length}) :\n${lines.join("\n")}`,
      }
    },
  }

  const transport: AgentToolDefinition = {
    name: "parent_get_transport",
    description: "Trajets et notifications transport des enfants du parent.",
    allowedRoles: ["PARENT"],
    requiredPermissions: [AGENT_PERMISSIONS.PARENT_TRANSPORT],
    riskLevel: 1,
    inputSchema: emptySchema,
    async execute(_input, context) {
      const routeStudents = await prisma.routeStudent.findMany({
        where: { parentId: context.userId },
        include: {
          route: { select: { name: true, startPointName: true, endPointName: true } },
          student: { select: { firstName: true, lastName: true } },
        },
      })
      const routeIds = [...new Set(routeStudents.map((rs) => rs.routeId))]
      const activeTrips =
        routeIds.length === 0
          ? []
          : await prisma.transportTrip.findMany({
              where: { routeId: { in: routeIds }, status: { in: ["STARTED", "PAUSED"] } },
              include: {
                transport: { select: { name: true, plateNumber: true } },
                route: { select: { name: true } },
              },
              orderBy: { startedAt: "desc" },
            })
      const notifications = await prisma.transportNotification.findMany({
        where: { parentId: context.userId },
        orderBy: { createdAt: "desc" },
        take: 8,
      })
      if (routeStudents.length === 0) {
        return { message: "Aucun trajet de transport n’est associé à votre compte." }
      }
      const routeLines = routeStudents.map((rs) => {
        const from = rs.route.startPointName ?? ""
        const to = rs.route.endPointName ?? ""
        const span = [from, to].filter(Boolean).join(" → ")
        return `• ${childLabel(rs.student)} — ${rs.route.name}${span ? ` (${span})` : ""}`
      })
      const tripLines = activeTrips.map((t) => {
        const bus = t.transport?.name || t.transport?.plateNumber || "bus"
        return `• En cours : ${t.route?.name ?? "trajet"} — ${bus} (${t.status})`
      })
      const notifLines = notifications.slice(0, 5).map((n) => {
        const date = new Date(n.createdAt).toLocaleString("fr-FR")
        return `• ${date} — ${n.message}`
      })
      return {
        message: [
          "Transport scolaire :",
          routeLines.join("\n"),
          tripLines.length ? `\nTrajets actifs :\n${tripLines.join("\n")}` : "\nAucun trajet en cours.",
          notifLines.length ? `\nDernières notifications :\n${notifLines.join("\n")}` : "",
        ]
          .filter(Boolean)
          .join("\n"),
      }
    },
  }

  const reclamation: AgentToolDefinition = {
    name: "parent_create_reclamation",
    description: "Envoie une communication / réclamation à l’école pour un enfant du parent.",
    allowedRoles: ["PARENT"],
    requiredPermissions: [AGENT_PERMISSIONS.PARENT_WRITE],
    riskLevel: 2,
    inputSchema: z
      .object({
        studentId: z.number().int().positive().optional(),
        subject: z.string().min(1).max(300),
        message: z.string().min(1).max(8000),
      })
      .strict(),
    async execute(input, context) {
      const parsed = input as { studentId?: number; subject: string; message: string }
      const kids = await childrenOfParent(context.userId, parsed.studentId)
      if (kids.length === 0) {
        throw new Error("Aucun enfant rattaché — impossible d’envoyer une communication.")
      }
      if (!parsed.studentId && kids.length > 1) {
        const list = kids.map((s) => `• ${childLabel(s)} (id ${s.id})`).join("\n")
        return {
          needsStudentId: true,
          children: kids.map((s) => ({ id: s.id, name: childLabel(s) })),
          message: `Plusieurs enfants sont rattachés. Précisez lequel concerne ce message :\n${list}`,
        }
      }
      const student = kids[0]
      const parent = await prisma.parent.findUnique({
        where: { id: context.userId },
        select: { email: true },
      })
      const complaint = await prisma.parentComplaint.create({
        data: {
          parentId: context.userId,
          studentId: student.id,
          subject: parsed.subject.trim(),
          message: parsed.message.trim(),
        },
      })
      try {
        await notifyAllAdmins({
          type: "reclamation",
          title: "Nouvelle communication parent",
          message: `${parent?.email ?? "Parent"} — ${childLabel(student)} : ${complaint.subject}`,
          linkUrl: "/admin/parent-messages",
          entityType: "parent_complaint",
          entityId: complaint.id,
        })
      } catch {
        // non bloquant
      }
      return {
        id: complaint.id,
        message: `Message envoyé à l’école (réf. #${complaint.id}) pour **${childLabel(student)}** — objet : ${complaint.subject}.`,
      }
    },
  }

  const explain: AgentToolDefinition = {
    name: "parent_explain_feature",
    description: "Guide de navigation du portail parent (comment / où).",
    allowedRoles: ["PARENT"],
    requiredPermissions: [AGENT_PERMISSIONS.PARENT_READ],
    riskLevel: 0,
    inputSchema: z.object({ query: z.string().min(1).max(200) }).strict(),
    async execute(input) {
      const query = (input as { query: string }).query.toLowerCase()
      const hit = PARENT_DASHBOARD_NAV.find(
        (e) => query.includes(e.label.toLowerCase()) || query.includes(e.href.replace("/parent/", "")),
      )
      if (hit) {
        return {
          message: `**${hit.label}** : ouvrez [${hit.label}](${hit.href}) dans le menu parent.`,
        }
      }
      return {
        message:
          "Espace parent : tableau de bord, absences, communication, orientation, galerie, transport, association, objets perdus. Dites le nom d’une rubrique pour le chemin exact.",
      }
    },
  }

  const overview: AgentToolDefinition = {
    name: "parent_portal_overview",
    description: "Vue d’ensemble du portail parent BotoSchool.",
    allowedRoles: ["PARENT"],
    requiredPermissions: [AGENT_PERMISSIONS.PARENT_READ],
    riskLevel: 0,
    inputSchema: emptySchema,
    async execute() {
      return {
        message:
          "Portail parent BotoSchool : suivez notes, bulletin PDF, absences, emploi du temps, transport et messages de classe de vos enfants, et écrivez à l’école depuis Communication.",
      }
    },
  }

  const sections: AgentToolDefinition = {
    name: "parent_list_sections",
    description: "Liste des rubriques du menu parent.",
    allowedRoles: ["PARENT"],
    requiredPermissions: [AGENT_PERMISSIONS.PARENT_READ],
    riskLevel: 0,
    inputSchema: emptySchema,
    async execute() {
      const items = PARENT_DASHBOARD_NAV.map((e) => `• ${e.label} — ${e.href}`)
      return { message: `Rubriques du portail parent :\n${items.join("\n")}` }
    },
  }

  for (const tool of [
    children,
    grades,
    absences,
    schedule,
    downloads,
    messages,
    transport,
    reclamation,
    explain,
    overview,
    sections,
  ]) {
    registerTool(tool)
  }
}
