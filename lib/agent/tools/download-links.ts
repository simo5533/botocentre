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

async function appendBulletinPdfLinks(
  links: DownloadLinkItem[],
  input: z.infer<typeof getDownloadLinksSchema>,
  semester: number,
): Promise<void> {
  const classes = await classesForDownloadLinks(input.queryHint, input.classId)
  if (classes.length === 0) {
    links.push({
      label: "Bulletin PDF",
      url: "/admin/bulletin",
      available: false,
      note: "Aucune classe — créez une classe d'abord.",
    })
    return
  }
  for (const c of classes) {
    links.push({
      label: `Bulletin PDF — ${c.name}${c.annee ? ` (${c.annee})` : ""} — S${semester}`,
      url: `/api/admin/bulletin/pdf?classId=${c.id}&semester=${semester}`,
      available: true,
      directFile: true,
    })
  }
}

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
      note: "Aucune classe dans le système.",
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

  if (kind === "bulletin" || kind === "all") {
    const semesters = input.semester ? [input.semester] : [1, 2]
    for (const sem of semesters) {
      await appendBulletinPdfLinks(links, input, sem)
    }
  }

  if (kind === "attestation" || kind === "all") {
    const items = await prisma.attestationRequest.findMany({
      where: { status: "TERMINEE" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        student: { select: { firstName: true, lastName: true } },
      },
    })
    if (items.length === 0) {
      links.push({
        label: "Attestations PDF",
        url: "/admin/attestations",
        available: false,
        note: "Aucune attestation terminée.",
      })
    } else {
      for (const a of items) {
        const who = `${a.student.firstName} ${a.student.lastName}`.trim()
        links.push({
          label: `Attestation #${a.id} — ${who}`,
          url: `/api/admin/attestations/${a.id}/download`,
          available: true,
          directFile: true,
        })
      }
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

  if (kind === "archive_pdf" || kind === "all") {
    const archives = await prisma.classRosterArchive.findMany({
      orderBy: { archivedAt: "desc" },
      select: { id: true, className: true, schoolYear: true },
    })
    if (archives.length === 0) {
      links.push({
        label: "Archives promotion (PDF)",
        url: "/admin/archives",
        available: false,
        note: "Aucune archive disponible.",
      })
    } else {
      for (const ar of archives) {
        const title = `${ar.className} — ${ar.schoolYear}`
        links.push({
          label: `Archive — ${title}`,
          url: `/api/admin/archive/class-rosters/${ar.id}/export-pdf`,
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
      "Retourne les liens PDF directs de téléchargement (bulletin, EDT, attestations, fiches élève, paiements, archives) pour toutes les classes ou celles demandées.",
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
