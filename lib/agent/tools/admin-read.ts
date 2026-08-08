import { z } from "zod"
import { prisma } from "@/database/db"
import { ENROLLMENT_STATUS } from "@/lib/enrollment/constants"
import { MASSAR_SYNC_STATUS } from "@/lib/massar/constants"
import { AGENT_PERMISSIONS } from "../permission-engine"
import { registerTool } from "../tool-registry"
import type { AgentToolDefinition } from "../types"

const emptySchema = z.object({}).strict()

const searchSchema = z
  .object({
    q: z.string().trim().min(1).max(120).optional(),
    take: z.number().int().min(1).max(50).optional(),
  })
  .strict()

export function registerAdminReadTools(): void {
  const dashboard: AgentToolDefinition = {
    name: "admin_get_dashboard_summary",
    description: "Résumé KPI admin (élèves, attestations, paiements du mois).",
    allowedRoles: ["ADMIN"],
    requiredPermissions: [AGENT_PERMISSIONS.ADMIN_STATS],
    riskLevel: 1,
    inputSchema: emptySchema,
    async execute() {
      const now = new Date()
      const yearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
      const [totalStudents, pendingAttestations, pendingEnrollments, paidThisMonth] =
        await Promise.all([
          prisma.student.count(),
          prisma.attestationRequest.count({ where: { status: "PENDING" } }).catch(() => 0),
          prisma.studentEnrollmentRequest.count({
            where: { status: ENROLLMENT_STATUS.PENDING, registrationType: "school" },
          }),
          prisma.studentMonthlyPaymentEntry
            .groupBy({
              by: ["studentId"],
              where: { yearMonth },
            })
            .then((rows) => rows.length)
            .catch(() => 0),
        ])
      return {
        yearMonth,
        totalStudents,
        pendingAttestations,
        pendingEnrollmentRequests: pendingEnrollments,
        paidStudentsThisMonth: paidThisMonth,
      }
    },
  }

  const listStudents: AgentToolDefinition<z.infer<typeof searchSchema>> = {
    name: "admin_list_students",
    description: "Liste ou recherche des élèves (nom, email). Lecture seule.",
    allowedRoles: ["ADMIN"],
    requiredPermissions: [AGENT_PERMISSIONS.ADMIN_STUDENTS_READ],
    riskLevel: 1,
    inputSchema: searchSchema,
    async execute(input) {
      const take = input.take ?? 20
      const q = input.q?.trim()
      const students = await prisma.student.findMany({
        where: q
          ? {
              OR: [
                { firstName: { contains: q } },
                { lastName: { contains: q } },
                { email: { contains: q } },
              ],
            }
          : {},
        orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
        take,
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          annee: true,
          filiere: true,
          classId: true,
          classe: { select: { name: true } },
        },
      })
      return {
        count: students.length,
        students: students.map((s) => ({
          id: s.id,
          name: `${s.firstName} ${s.lastName}`.trim(),
          email: s.email,
          annee: s.annee,
          filiere: s.filiere,
          className: s.classe?.name ?? null,
        })),
      }
    },
  }

  const enrollments: AgentToolDefinition<{
    status?: "PENDING" | "APPROVED" | "REJECTED"
    take?: number
  }> = {
    name: "admin_list_registration_requests",
    description: "Demandes d’inscription à l’école (compteurs + dernières en attente).",
    allowedRoles: ["ADMIN"],
    requiredPermissions: [AGENT_PERMISSIONS.ADMIN_ENROLLMENT_READ],
    riskLevel: 1,
    inputSchema: z
      .object({
        status: z.enum(["PENDING", "APPROVED", "REJECTED"]).optional(),
        take: z.number().int().min(1).max(50).optional(),
      })
      .strict(),
    async execute(input) {
      const status = input.status ?? ENROLLMENT_STATUS.PENDING
      const take = input.take ?? 15
      const [items, counts] = await Promise.all([
        prisma.studentEnrollmentRequest.findMany({
          where: { status, registrationType: "school" },
          orderBy: { createdAt: "desc" },
          take,
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            annee: true,
            filiere: true,
            status: true,
            createdAt: true,
          },
        }),
        prisma.studentEnrollmentRequest.groupBy({
          by: ["status"],
          where: { registrationType: "school" },
          _count: { id: true },
        }),
      ])
      const countMap = { PENDING: 0, APPROVED: 0, REJECTED: 0 }
      for (const c of counts) {
        if (c.status in countMap) {
          countMap[c.status as keyof typeof countMap] = c._count.id
        }
      }
      return {
        counts: countMap,
        items: items.map((r) => ({
          id: r.id,
          name: `${r.firstName} ${r.lastName}`.trim(),
          email: r.email,
          annee: r.annee,
          filiere: r.filiere,
          status: r.status,
          createdAt: r.createdAt.toISOString(),
        })),
      }
    },
  }

  const unpaid: AgentToolDefinition<{ yearMonth?: string; take?: number }> = {
    name: "admin_get_unpaid_students",
    description: "Élèves sans paiement enregistré pour le mois courant (extrait).",
    allowedRoles: ["ADMIN"],
    requiredPermissions: [AGENT_PERMISSIONS.ADMIN_PAYMENTS_READ],
    riskLevel: 1,
    inputSchema: z
      .object({
        yearMonth: z
          .string()
          .regex(/^\d{4}-\d{2}$/)
          .optional(),
        take: z.number().int().min(1).max(50).optional(),
      })
      .strict(),
    async execute(input) {
      const now = new Date()
      const yearMonth =
        input.yearMonth ??
        `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
      const take = input.take ?? 20
      const paidIds = await prisma.studentMonthlyPaymentEntry.findMany({
        where: { yearMonth },
        select: { studentId: true },
        distinct: ["studentId"],
      })
      const paidSet = new Set(paidIds.map((p) => p.studentId))
      const students = await prisma.student.findMany({
        orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
        take: 400,
        select: {
          id: true,
          firstName: true,
          lastName: true,
          classe: { select: { name: true, referenceMonthlyFee: true } },
        },
      })
      const unpaidRows = students
        .filter((s) => !paidSet.has(s.id))
        .slice(0, take)
        .map((s) => ({
          id: s.id,
          name: `${s.firstName} ${s.lastName}`.trim(),
          className: s.classe?.name ?? null,
          referenceFee: s.classe?.referenceMonthlyFee
            ? Number(s.classe.referenceMonthlyFee)
            : null,
        }))
      return { yearMonth, count: unpaidRows.length, students: unpaidRows }
    },
  }

  const absences: AgentToolDefinition<{ take?: number }> = {
    name: "admin_list_absences",
    description: "Dernières absences saisies (lecture).",
    allowedRoles: ["ADMIN"],
    requiredPermissions: [AGENT_PERMISSIONS.ADMIN_ABSENCES_READ],
    riskLevel: 1,
    inputSchema: z.object({ take: z.number().int().min(1).max(50).optional() }).strict(),
    async execute(input) {
      const take = input.take ?? 20
      const rows = await prisma.classAbsence.findMany({
        orderBy: { createdAt: "desc" },
        take,
        include: {
          student: { select: { id: true, firstName: true, lastName: true } },
          slot: { include: { classe: { select: { name: true } } } },
        },
      })
      return {
        count: rows.length,
        absences: rows.map((a) => ({
          id: a.id,
          date: a.date,
          justified: a.justified,
          studentName: `${a.student.firstName} ${a.student.lastName}`.trim(),
          className: a.slot.classe?.name ?? null,
        })),
      }
    },
  }

  const calendar: AgentToolDefinition<{ take?: number }> = {
    name: "admin_get_calendar_events",
    description: "Événements du calendrier scolaire.",
    allowedRoles: ["ADMIN"],
    requiredPermissions: [AGENT_PERMISSIONS.ADMIN_CALENDAR_READ],
    riskLevel: 1,
    inputSchema: z.object({ take: z.number().int().min(1).max(50).optional() }).strict(),
    async execute(input) {
      const take = input.take ?? 15
      const events = await prisma.calendarEvent.findMany({
        orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
        take,
        select: {
          id: true,
          title: true,
          date: true,
          category: true,
          type: true,
        },
      })
      return {
        count: events.length,
        events: events.map((e) => ({
          id: e.id,
          title: e.title,
          date: e.date,
          category: e.category,
          type: e.type,
        })),
      }
    },
  }

  const massarHint: AgentToolDefinition = {
    name: "admin_get_massar_queue_summary",
    description: "Résumé file MASSAR (en attente / échec / synchronisés).",
    allowedRoles: ["ADMIN"],
    requiredPermissions: [AGENT_PERMISSIONS.ADMIN_READ],
    riskLevel: 1,
    inputSchema: emptySchema,
    async execute() {
      const [pending, failed, synced] = await Promise.all([
        prisma.massarSyncQueue.count({ where: { status: MASSAR_SYNC_STATUS.PENDING } }),
        prisma.massarSyncQueue.count({ where: { status: MASSAR_SYNC_STATUS.FAILED } }),
        prisma.massarSyncQueue.count({ where: { status: MASSAR_SYNC_STATUS.SYNCED } }),
      ])
      return { pending, failed, synced }
    },
  }

  for (const t of [
    dashboard,
    listStudents,
    enrollments,
    unpaid,
    absences,
    calendar,
    massarHint,
  ]) {
    registerTool(t)
  }
}
