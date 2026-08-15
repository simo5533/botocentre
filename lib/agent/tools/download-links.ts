import { z } from "zod"
import { prisma } from "@/database/db"
import { extractStudentNameQuery } from "@/lib/agent/entity-resolution/admin-entity-resolver"
import {
  detectDownloadDocumentKind,
  formatDownloadLinksForUser,
  type DownloadDocumentKind,
  type DownloadLinkItem,
} from "@/lib/agent/download-links"
import { AGENT_PERMISSIONS } from "../permission-engine"
import { registerTool } from "../tool-registry"
import type { AgentContext, AgentToolDefinition } from "../types"

const getDownloadLinksSchema = z
  .object({
    documentType: z.enum(["bulletin", "attestation", "emploi", "student_pdf", "payment_pdf", "archive_pdf", "all"]).optional(),
    classId: z.coerce.number().int().positive().optional(),
    studentId: z.coerce.number().int().positive().optional(),
    semester: z.union([z.literal(1), z.literal(2)]).optional(),
    /** Texte original pour détecter le type si documentType absent. */
    queryHint: z.string().max(500).optional(),
  })
  .strict()

async function resolveClassId(
  input: z.infer<typeof getDownloadLinksSchema>,
  context: AgentContext,
): Promise<number | null> {
  if (input.classId) return input.classId
  const name = input.queryHint ? extractStudentNameQuery(input.queryHint) : null
  if (name) {
    const student = await prisma.student.findFirst({
      where: {
        OR: [
          { firstName: { contains: name.split(/\s+/)[0] } },
          { lastName: { contains: name.split(/\s+/).slice(-1)[0] } },
        ],
      },
      select: { classId: true },
    })
    if (student?.classId) return student.classId
  }
  return null
}

async function buildAdminDownloadLinks(
  kind: DownloadDocumentKind,
  input: z.infer<typeof getDownloadLinksSchema>,
  context: AgentContext,
): Promise<{ links: DownloadLinkItem[]; message: string }> {
  const links: DownloadLinkItem[] = []
  const semester = input.semester ?? 1

  if (kind === "bulletin" || kind === "all") {
    const classId = await resolveClassId(input, context)
    if (classId) {
      const classe = await prisma.classe.findUnique({
        where: { id: classId },
        select: { name: true },
      })
      links.push({
        label: `Bulletin PDF — ${classe?.name ?? `classe #${classId}`} (S${semester})`,
        url: `/api/admin/bulletin/pdf?classId=${classId}&semester=${semester}`,
        available: true,
        directFile: true,
      })
    } else {
      const classes = await prisma.classe.findMany({
        orderBy: { name: "asc" },
        take: 15,
        select: { id: true, name: true },
      })
      for (const c of classes) {
        links.push({
          label: `Bulletin PDF — ${c.name} (S${semester})`,
          url: `/api/admin/bulletin/pdf?classId=${c.id}&semester=${semester}`,
          available: true,
          directFile: true,
        })
      }
      if (classes.length === 0) {
        links.push({
          label: "Bulletin PDF",
          url: "/admin/bulletin",
          available: false,
          note: "Aucune classe — créez une classe d’abord.",
        })
      }
    }
  }

  if (kind === "attestation" || kind === "all") {
    const items = await prisma.attestationRequest.findMany({
      where: { status: "TERMINEE" },
      orderBy: { createdAt: "desc" },
      take: 10,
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
    const classId = await resolveClassId(input, context)
    links.push({
      label: classId ? `Emploi du temps — classe #${classId}` : "Emploi du temps (export PDF)",
      url: classId ? `/admin/classes` : "/admin/classes",
      available: true,
      note: "Ouvrez la classe → onglet Emploi du temps → bouton « Export PDF ».",
    })
  }

  if (kind === "student_pdf" || kind === "all") {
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
    } else {
      links.push({
        label: "Fiche élève (PDF)",
        url: "/admin/students",
        available: true,
        note: "Ouvrez un élève → bouton « Télécharger PDF », ou précisez l’ID (#123).",
      })
    }
  }

  if (kind === "payment_pdf" || kind === "all") {
    links.push({
      label: "Export paiements (PDF)",
      url: "/api/admin/payments/export-pdf",
      available: true,
      directFile: true,
      note: "Filtres appliqués selon la page Trésorerie.",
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
    }
  }

  if (kind === "archive_pdf" || kind === "all") {
    const archives = await prisma.classRosterArchive.findMany({
      orderBy: { archivedAt: "desc" },
      take: 10,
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

  const intro =
    links.filter((l) => l.available).length > 0
      ? "Voici les liens de téléchargement (copiez ou ouvrez dans le navigateur) :"
      : undefined
  return { links, message: formatDownloadLinksForUser(links, intro, context.appOrigin) }
}

async function buildProfessorDownloadLinks(
  baseUrl?: string | null,
): Promise<{ links: DownloadLinkItem[]; message: string }> {
  const links: DownloadLinkItem[] = [
    {
      label: "Mon emploi du temps",
      url: "/prof/dashboard",
      available: true,
      note: "Consultez l’onglet Emploi du temps sur votre tableau de bord.",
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
      "Retourne les liens de téléchargement (bulletin PDF, attestations, emploi du temps, fiche élève). Utiliser quand l’utilisateur demande un lien ou un téléchargement.",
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
