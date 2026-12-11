import { prisma } from "@/database/db"
import {
  detectDownloadDocumentKind,
  formatDownloadLinksForUser,
  type DownloadDocumentKind,
  type DownloadLinkItem,
} from "@/lib/agent/download-links"
import { downloadLinksIntro } from "@/lib/agent/download-links-i18n"
import { classesForDownloadLinks } from "@/lib/agent/resolve-classes-for-query"
import { AGENT_PERMISSIONS } from "../permission-engine"
import { registerTool } from "../tool-registry"
import type { AgentContext, AgentToolDefinition } from "../types"
import { z } from "zod"

const getDownloadLinksSchema = z
  .object({
    documentType: z
      .enum(["bulletin", "attestation", "emploi", "student_pdf", "payment_pdf", "archive_pdf", "all"])
      .optional(),
    classId: z.coerce.number().int().positive().optional(),
    studentId: z.coerce.number().int().positive().optional(),
    semester: z.union([z.literal(1), z.literal(2)]).optional(),
    queryHint: z.string().max(500).optional(),
  })
  .strict()

async function appendSchedulePdfLinks(
  links: DownloadLinkItem[],
  input: z.infer<typeof getDownloadLinksSchema>,
): Promise<void> {
  const classes = await classesForDownloadLinks(input.queryHint, input.classId)
  if (classes.length === 0) {
    links.push({
      label: "Emploi du temps (PDF)",
      url: "/admin/classes",
      available: false,
      note: "Aucun groupe dans le système.",
    })
    return
  }
  const slotCounts = await prisma.classScheduleSlot.groupBy({
    by: ["classId"],
    where: { classId: { in: classes.map((c) => c.id) } },
    _count: { _all: true },
  })
  const countByClass = new Map(slotCounts.map((s) => [s.classId, s._count._all]))
  for (const c of classes) {
    const slotCount = countByClass.get(c.id) ?? 0
    links.push({
      label: `Emploi du temps PDF — ${c.name}${c.annee ? ` (${c.annee})` : ""}`,
      url: `/api/admin/classes/${c.id}/schedule/export-pdf`,
      available: slotCount > 0,
      directFile: true,
      note: slotCount > 0 ? undefined : "Aucun créneau — générez l'EDT d'abord.",
    })
  }
}

async function appendStudentFichePdfLinks(
  links: DownloadLinkItem[],
  input: z.infer<typeof getDownloadLinksSchema>,
): Promise<void> {
  if (input.studentId) {
    const s = await prisma.student.findUnique({
      where: { id: input.studentId },
      select: { firstName: true, lastName: true },
    })
    links.push({
      label: s ? `Fiche élève — ${s.firstName} ${s.lastName}` : `Fiche élève #${input.studentId}`,
      url: `/api/admin/students/${input.studentId}/export-pdf`,
      available: !!s,
      directFile: true,
    })
    return
  }
  const students = await prisma.student.findMany({
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    select: { id: true, firstName: true, lastName: true, classe: { select: { name: true } } },
  })
  if (students.length === 0) {
    links.push({
      label: "Fiche élève (PDF)",
      url: "/admin/students",
      available: false,
      note: "Aucun élève enregistré.",
    })
    return
  }
  for (const s of students) {
    const who = `${s.firstName} ${s.lastName}`.trim()
    links.push({
      label: `Fiche élève — ${who}${s.classe?.name ? ` (${s.classe.name})` : ""}`,
      url: `/api/admin/students/${s.id}/export-pdf`,
      available: true,
      directFile: true,
    })
  }
}

async function buildAdminDownloadLinks(
  kind: DownloadDocumentKind,
  input: z.infer<typeof getDownloadLinksSchema>,
  context: AgentContext,
): Promise<{ links: DownloadLinkItem[]; message: string }> {
  const links: DownloadLinkItem[] = []

  if (kind === "bulletin" || kind === "attestation" || kind === "archive_pdf") {
    return {
      links: [],
      message:
        "Ce document n’est pas proposé dans le centre de soutien. Utilisez emploi du temps, fiches élève ou exports paiements.",
    }
  }

  if (kind === "emploi" || kind === "all") {
    await appendSchedulePdfLinks(links, input)
  }

  if (kind === "student_pdf" || kind === "all") {
    await appendStudentFichePdfLinks(links, input)
  }

  if (kind === "payment_pdf" || kind === "all") {
    links.push({
      label: "Export paiements (PDF)",
      url: "/api/admin/payments/export-pdf",
      available: true,
      directFile: true,
    })
    links.push({
      label: "Analytics trésorerie (PDF)",
      url: "/api/admin/payments/analytics-pdf",
      available: true,
      directFile: true,
    })
    if (input.studentId) {
      links.push({
        label: `Reçu paiement élève #${input.studentId}`,
        url: `/api/admin/students/${input.studentId}/export-payment-pdf`,
        available: true,
        directFile: true,
      })
    } else {
      const students = await prisma.student.findMany({
        orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
        select: { id: true, firstName: true, lastName: true },
      })
      for (const s of students) {
        const who = `${s.firstName} ${s.lastName}`.trim()
        links.push({
          label: `Reçu paiement — ${who}`,
          url: `/api/admin/students/${s.id}/export-payment-pdf`,
          available: true,
          directFile: true,
        })
      }
    }
  }

  const intro = downloadLinksIntro(
    context.locale,
    links.filter((l) => l.available).length > 0,
  )
  return { links, message: formatDownloadLinksForUser(links, intro, context.appOrigin, context.locale) }
}

async function buildProfessorDownloadLinks(
  baseUrl?: string | null,
): Promise<{ links: DownloadLinkItem[]; message: string }> {
  const links: DownloadLinkItem[] = [
    {
      label: "Mon emploi du temps (consultation)",
      url: "/prof/dashboard",
      available: true,
      note: "Tableau de bord professeur → onglet Emploi du temps.",
    },
  ]
  return {
    links,
    message: formatDownloadLinksForUser(
      links,
      "Voici où accéder à votre emploi du temps :",
      baseUrl,
    ),
  }
}

export function registerDownloadLinkTools(): void {
  const adminTool: AgentToolDefinition = {
    name: "getDownloadLinks",
    description:
      "Retourne les liens PDF directs (EDT, fiches élève, paiements). Pas de bulletin, attestations ni archives.",
    allowedRoles: ["ADMIN"],
    requiredPermissions: [AGENT_PERMISSIONS.ADMIN_READ],
    riskLevel: 1,
    inputSchema: getDownloadLinksSchema,
    async execute(input, context) {
      const parsed = getDownloadLinksSchema.parse(input)
      const kind =
        parsed.documentType ??
        (parsed.queryHint ? detectDownloadDocumentKind(parsed.queryHint) : null) ??
        "all"
      const { links, message } = await buildAdminDownloadLinks(kind, parsed, context)
      return { documentType: kind, links, message }
    },
  }

  const profTool: AgentToolDefinition = {
    name: "professor_get_download_links",
    description: "Liens utiles (emploi du temps professeur).",
    allowedRoles: ["PROFESSOR"],
    requiredPermissions: [AGENT_PERMISSIONS.PROF_SCHEDULE],
    riskLevel: 1,
    inputSchema: z.object({}).strict(),
    async execute(_input, context) {
      const { links, message } = await buildProfessorDownloadLinks(context.appOrigin)
      return { links, message }
    },
  }

  registerTool(adminTool)
  registerTool(profTool)
}
