/**
 * Outils function calling — assistant IA admin (guide du panneau)
 */

import { prisma } from "@/database/db"
import { logger } from "@/lib/logger"
import type { AdminFeatureKey } from "@/ai/admin-portal-guides"
import {
  formatAdminGuideForAssistant,
  getAdminGuideForFeature,
  getAdminPortalOverviewText,
  listAdminSectionsText,
  resolveAdminFeatureKey,
} from "@/ai/admin-portal-guides"
import { createStudentRecord } from "@/lib/admin/create-student"

export interface AdminToolDefinition {
  name: string
  description: string
  parameters: {
    type: "object"
    properties: Record<
      string,
      {
        type: string
        description: string
        enum?: string[]
      }
    >
    required?: string[]
  }
}

export interface AdminToolCall {
  name: string
  arguments: Record<string, unknown>
}

export interface AdminToolResult {
  success: boolean
  data?: unknown
  error?: string
}

const ADMIN_FEATURE_ENUM = [
  "overview",
  "dashboard",
  "students",
  "inscriptions",
  "classes",
  "archives",
  "absences",
  "base_donnees",
  "bulletin",
  "payments",
  "parent_messages",
  "association_parents",
  "modules_par_annee",
  "decisions",
  "orientation",
  "attestations",
  "massar",
  "calendar",
  "canteen",
  "transport",
  "transport_live",
  "objets_perdus",
  "personnel",
  "kb",
  "audit_logs",
  "settings",
  "assistant",
] as const

const ADMIN_FEATURE_KEYS = new Set<string>(ADMIN_FEATURE_ENUM)

export const explainAdminFeatureTool: AdminToolDefinition = {
  name: "explainAdminFeature",
  description:
    "Explique pas à pas une rubrique du panneau admin BotoSchool (menu, URL, étapes). Pour « comment faire » ou « où trouver ».",
  parameters: {
    type: "object",
    properties: {
      feature: {
        type: "string",
        description: "Rubrique admin",
        enum: [...ADMIN_FEATURE_ENUM],
      },
      question: {
        type: "string",
        description: "Question originale (contexte)",
      },
    },
    required: ["feature"],
  },
}

export const getAdminPortalOverviewTool: AdminToolDefinition = {
  name: "getAdminPortalOverview",
  description: "Vue d'ensemble du panneau admin : menu, rôles, navigation. Pour nouveaux admins.",
  parameters: { type: "object", properties: {} },
}

export const listAdminSectionsTool: AdminToolDefinition = {
  name: "listAdminSections",
  description: "Liste toutes les sections du menu admin avec description courte.",
  parameters: { type: "object", properties: {} },
}

export const getAdminStatsSummaryTool: AdminToolDefinition = {
  name: "getAdminStatsSummary",
  description: "Statistiques KPI du dashboard (étudiants, attestations, en attente).",
  parameters: { type: "object", properties: {} },
}

export async function executeExplainAdminFeature(
  feature: string,
  question?: string,
): Promise<AdminToolResult> {
  try {
    let key = feature as AdminFeatureKey
    if (!ADMIN_FEATURE_KEYS.has(key) && question) {
      const resolved = resolveAdminFeatureKey(question)
      if (resolved) key = resolved
    }
    if (!ADMIN_FEATURE_KEYS.has(key)) {
      return { success: false, error: `Rubrique inconnue: ${feature}` }
    }
    const guide = getAdminGuideForFeature(key)
    return {
      success: true,
      data: {
        feature: key,
        title: guide.title,
        menuLabel: guide.menuLabel,
        path: guide.path,
        formattedGuide: formatAdminGuideForAssistant(guide),
        steps: guide.steps,
      },
    }
  } catch (error) {
    logger.error("[Admin AI Tools] explainAdminFeature", error)
    return { success: false, error: "Guide admin indisponible" }
  }
}

export async function executeGetAdminPortalOverview(): Promise<AdminToolResult> {
  return { success: true, data: { overview: getAdminPortalOverviewText() } }
}

export async function executeListAdminSections(): Promise<AdminToolResult> {
  return { success: true, data: { sections: listAdminSectionsText() } }
}

export async function executeGetAdminStatsSummary(): Promise<AdminToolResult> {
  try {
    const [students, totalAtt, pendingAtt, completedAtt] = await Promise.all([
      prisma.student.count(),
      prisma.attestationRequest.count(),
      prisma.attestationRequest.count({ where: { status: "EN_COURS" } }),
      prisma.attestationRequest.count({ where: { status: "TERMINEE" } }),
    ])
    return {
      success: true,
      data: {
        totalStudents: students,
        totalAttestations: totalAtt,
        pendingAttestations: pendingAtt,
        completedAttestations: completedAtt,
        dashboardPath: "/admin/dashboard",
      },
    }
  } catch (error) {
    logger.error("[Admin AI Tools] getAdminStatsSummary", error)
    return { success: false, error: "Statistiques indisponibles" }
  }
}

/** ——— Actions métier réelles ——— */

export const createStudentTool: AdminToolDefinition = {
  name: "createStudent",
  description:
    "Crée RÉELLEMENT un élève en base. À utiliser dès que l’admin demande d’ajouter/créer un étudiant et que prénom, nom, email et année/classe sont connus. Mot de passe optionnel (généré sinon).",
  parameters: {
    type: "object",
    properties: {
      firstName: { type: "string", description: "Prénom" },
      lastName: { type: "string", description: "Nom de famille" },
      email: { type: "string", description: "Email de connexion unique" },
      annee: {
        type: "string",
        description: "Classe scolaire exacte (ex. « 1ère année primaire », « 2ème année collège »)",
      },
      password: {
        type: "string",
        description: "Mot de passe (≥6). Si omis, un mot de passe temporaire est généré.",
      },
      phone: { type: "string", description: "Téléphone (optionnel)" },
      classId: { type: "number", description: "ID classe BotoSchool (optionnel)" },
      fatherName: { type: "string", description: "Nom du père (optionnel)" },
      motherName: { type: "string", description: "Nom de la mère (optionnel)" },
      codeMassar: { type: "string", description: "Code MASSAR (optionnel)" },
    },
    required: ["firstName", "lastName", "email", "annee"],
  },
}

export const listStudentsTool: AdminToolDefinition = {
  name: "listStudents",
  description: "Liste ou recherche des élèves (données réelles).",
  parameters: {
    type: "object",
    properties: {
      q: { type: "string", description: "Recherche nom / email" },
      take: { type: "number", description: "Nombre max (défaut 15)" },
    },
  },
}

export const listUnpaidStudentsTool: AdminToolDefinition = {
  name: "listUnpaidStudents",
  description: "Liste les élèves sans paiement pour le mois courant (données réelles).",
  parameters: {
    type: "object",
    properties: {
      take: { type: "number", description: "Nombre max (défaut 20)" },
    },
  },
}

export const listPendingEnrollmentsTool: AdminToolDefinition = {
  name: "listPendingEnrollments",
  description: "Demandes d’inscription école en attente (données réelles).",
  parameters: {
    type: "object",
    properties: {
      take: { type: "number", description: "Nombre max (défaut 15)" },
    },
  },
}

export async function executeCreateStudent(args: Record<string, unknown>): Promise<AdminToolResult> {
  const classIdRaw = args.classId
  const classId =
    typeof classIdRaw === "number"
      ? classIdRaw
      : typeof classIdRaw === "string" && /^\d+$/.test(classIdRaw)
        ? Number.parseInt(classIdRaw, 10)
        : undefined

  const result = await createStudentRecord({
    firstName: String(args.firstName ?? ""),
    lastName: String(args.lastName ?? ""),
    email: String(args.email ?? ""),
    annee: String(args.annee ?? ""),
    password: args.password != null && String(args.password).trim() ? String(args.password) : undefined,
    phone: args.phone != null ? String(args.phone) : undefined,
    fatherName: args.fatherName != null ? String(args.fatherName) : undefined,
    motherName: args.motherName != null ? String(args.motherName) : undefined,
    codeMassar: args.codeMassar != null ? String(args.codeMassar) : undefined,
    classId: classId ?? null,
  })

  if (result.ok === false) {
    return { success: false, error: result.error }
  }

  return {
    success: true,
    data: {
      created: true,
      student: result.student,
      temporaryPassword: result.temporaryPassword,
      passwordWasGenerated: result.passwordWasGenerated,
      studentsPath: "/admin/students",
      message: result.passwordWasGenerated
        ? `Élève créé. Mot de passe temporaire : ${result.temporaryPassword}`
        : "Élève créé avec le mot de passe fourni.",
    },
  }
}

export async function executeListStudents(args: Record<string, unknown>): Promise<AdminToolResult> {
  try {
    const q = args.q != null ? String(args.q).trim() : ""
    const take = Math.min(50, Math.max(1, Number(args.take) || 15))
    const where = q
      ? {
          OR: [
            { email: { contains: q } },
            { firstName: { contains: q } },
            { lastName: { contains: q } },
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
        },
      }),
      prisma.student.count({ where }),
    ])
    return { success: true, data: { total, take, items } }
  } catch (error) {
    logger.error("[Admin AI Tools] listStudents", error)
    return { success: false, error: "Liste élèves indisponible" }
  }
}

export async function executeListUnpaidStudents(args: Record<string, unknown>): Promise<AdminToolResult> {
  try {
    const take = Math.min(50, Math.max(1, Number(args.take) || 20))
    const now = new Date()
    const yearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
    const paid = await prisma.studentMonthlyPaymentEntry.findMany({
      where: { yearMonth },
      select: { studentId: true },
      distinct: ["studentId"],
    })
    const paidIds = new Set(paid.map((p) => p.studentId))
    const students = await prisma.student.findMany({
      take: 500,
      orderBy: { lastName: "asc" },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        annee: true,
        classId: true,
      },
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
  } catch (error) {
    logger.error("[Admin AI Tools] listUnpaidStudents", error)
    return { success: false, error: "Impayés indisponibles" }
  }
}

export async function executeListPendingEnrollments(
  args: Record<string, unknown>,
): Promise<AdminToolResult> {
  try {
    const take = Math.min(50, Math.max(1, Number(args.take) || 15))
    const items = await prisma.studentEnrollmentRequest.findMany({
      where: { status: "PENDING", registrationType: "school" },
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
    })
    const pendingCount = await prisma.studentEnrollmentRequest.count({
      where: { status: "PENDING", registrationType: "school" },
    })
    return { success: true, data: { pendingCount, items } }
  } catch (error) {
    logger.error("[Admin AI Tools] listPendingEnrollments", error)
    return { success: false, error: "Inscriptions indisponibles" }
  }
}

export const adminAvailableTools: AdminToolDefinition[] = [
  explainAdminFeatureTool,
  getAdminPortalOverviewTool,
  listAdminSectionsTool,
  getAdminStatsSummaryTool,
  createStudentTool,
  listStudentsTool,
  listUnpaidStudentsTool,
  listPendingEnrollmentsTool,
]

export function adminToolsToOpenAIFunctions() {
  return adminAvailableTools.map((tool) => ({
    type: "function" as const,
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
    },
  }))
}

export async function executeAdminTool(toolCall: AdminToolCall): Promise<AdminToolResult> {
  const { name, arguments: args } = toolCall
  try {
    switch (name) {
      case "explainAdminFeature":
        return await executeExplainAdminFeature(
          String(args.feature ?? ""),
          args.question != null ? String(args.question) : undefined,
        )
      case "getAdminPortalOverview":
        return await executeGetAdminPortalOverview()
      case "listAdminSections":
        return await executeListAdminSections()
      case "getAdminStatsSummary":
        return await executeGetAdminStatsSummary()
      case "createStudent":
        return await executeCreateStudent(args)
      case "listStudents":
        return await executeListStudents(args)
      case "listUnpaidStudents":
        return await executeListUnpaidStudents(args)
      case "listPendingEnrollments":
        return await executeListPendingEnrollments(args)
      default:
        return { success: false, error: `Outil inconnu: ${name}` }
    }
  } catch (error) {
    logger.error(`[Admin AI Tools] Error executing ${name}`, error)
    return { success: false, error: "Erreur outil admin" }
  }
}

/** Réponse locale sans OpenAI */
export function getLocalAdminAssistantAnswer(question: string): string {
  const trimmed = question.trim()
  if (!trimmed) {
    return "Posez une question ou un ordre : « Ajouter un élève … », « Afficher les impayés », « Demandes en attente »."
  }

  const q = trimmed.toLowerCase()
  if (
    q.includes("liste") &&
    (q.includes("section") || q.includes("rubrique") || q.includes("menu"))
  ) {
    return `📋 **Sections du panneau admin**\n\n${listAdminSectionsText()}`
  }

  if (
    q.includes("comment") &&
    (q.includes("marche") || q.includes("utiliser") || q.includes("portail") || q.includes("admin"))
  ) {
    return getAdminPortalOverviewText()
  }

  const key = resolveAdminFeatureKey(trimmed)
  if (key) {
    return formatAdminGuideForAssistant(getAdminGuideForFeature(key))
  }

  return [
    "Je suis l’assistant admin BotoSchool : je **guide** et j’**exécute** des actions.",
    "",
    "Exemples d’ordres :",
    "- « Ajoute un élève Sara Amrani, email sara@ecole.ma, 1ère année primaire »",
    "- « Affiche les impayés »",
    "- « Liste les demandes d’inscription »",
    "- « Combien d’élèves ? »",
  ].join("\n")
}
