/**
 * Outils function calling — assistant IA admin
 * Guides UI + actions métier réelles (lecture / écriture).
 */

import { logger } from "@/lib/logger"
import type { AdminFeatureKey } from "@/ai/admin-portal-guides"
import {
  formatAdminGuideForAssistant,
  getAdminGuideForFeature,
  getAdminPortalOverviewText,
  listAdminSectionsText,
  resolveAdminFeatureKey,
} from "@/ai/admin-portal-guides"
import { actionToolDefinitions, executeActionTool } from "./admin-action-tools"
import type { AdminToolCall, AdminToolDefinition, AdminToolResult } from "./admin-tool-types"

export type { AdminToolCall, AdminToolDefinition, AdminToolResult }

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
    "Explique pas à pas une rubrique du panneau (uniquement si on demande « comment » / « où »).",
  parameters: {
    type: "object",
    properties: {
      feature: {
        type: "string",
        description: "Rubrique admin",
        enum: [...ADMIN_FEATURE_ENUM],
      },
      question: { type: "string", description: "Question originale" },
    },
    required: ["feature"],
  },
}

export const getAdminPortalOverviewTool: AdminToolDefinition = {
  name: "getAdminPortalOverview",
  description: "Vue d'ensemble du panneau pour nouveaux admins.",
  parameters: { type: "object", properties: {} },
}

export const listAdminSectionsTool: AdminToolDefinition = {
  name: "listAdminSections",
  description: "Liste des sections du menu admin.",
  parameters: { type: "object", properties: {} },
}

const guideTools: AdminToolDefinition[] = [
  explainAdminFeatureTool,
  getAdminPortalOverviewTool,
  listAdminSectionsTool,
]

/** Guides + toutes les actions lecture/écriture */
export const adminAvailableTools: AdminToolDefinition[] = [...guideTools, ...actionToolDefinitions]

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

async function executeExplainAdminFeature(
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

export async function executeAdminTool(
  toolCall: AdminToolCall,
  ctx?: { adminId?: number },
): Promise<AdminToolResult> {
  const { name, arguments: args } = toolCall
  try {
    switch (name) {
      case "explainAdminFeature":
        return await executeExplainAdminFeature(
          String(args.feature ?? ""),
          args.question != null ? String(args.question) : undefined,
        )
      case "getAdminPortalOverview":
        return { success: true, data: { overview: getAdminPortalOverviewText() } }
      case "listAdminSections":
        return { success: true, data: { sections: listAdminSectionsText() } }
      default: {
        const actionResult = await executeActionTool(name, args, ctx)
        if (actionResult) return actionResult
        return { success: false, error: `Outil inconnu: ${name}` }
      }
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
    return "Donnez une tâche : « Ajoute un élève … », « Affiche les impayés », « Approuve l’inscription #12 », « Enregistre un paiement »…"
  }

  const q = trimmed.toLowerCase()
  if (q.includes("liste") && (q.includes("section") || q.includes("menu"))) {
    return `📋 **Sections**\n\n${listAdminSectionsText()}`
  }
  if (q.includes("comment") && (q.includes("marche") || q.includes("admin"))) {
    return getAdminPortalOverviewText()
  }
  const key = resolveAdminFeatureKey(trimmed)
  if (key) return formatAdminGuideForAssistant(getAdminGuideForFeature(key))

  return [
    "Agent IA BotoSchool — **tâches → actions réelles** (ajouter, modifier, supprimer).",
    "Exemples : créer/modifier/supprimer élève, paiement, classe, inscription, absences, attestations, calendrier, personnel.",
  ].join("\n")
}
