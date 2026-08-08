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

export const adminAvailableTools: AdminToolDefinition[] = [
  explainAdminFeatureTool,
  getAdminPortalOverviewTool,
  listAdminSectionsTool,
  getAdminStatsSummaryTool,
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
    return "Posez-moi une question sur le panneau admin : par exemple « Comment ajouter un étudiant ? » ou « Où gérer les absences ? »."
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
    "Je suis l'assistant guide du panneau admin BotoSchool.",
    "",
    "Je peux vous expliquer :",
    "- **Étudiants**, **Classes**, **Absences**, **Attestations**",
    "- **Transport**, **Cantine**, **Orientation**, **Bulletin**",
    "- **Personnel**, **Paramètres**, **Archives**, etc.",
    "",
    "💡 Exemples : « Comment créer une classe ? », « Où valider une attestation ? », « Liste des rubriques admin »",
  ].join("\n")
}
