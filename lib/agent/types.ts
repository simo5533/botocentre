import { z } from "zod"

/** Rôles supportés par l’agent. */
export type AgentRole = "ADMIN" | "PROFESSOR" | "STUDENT" | "PARENT"

export type AgentLocale = "fr" | "ar" | "darija" | "en"

export type AgentIntent =
  | "ANSWER"
  | "NAVIGATE"
  | "SEARCH"
  | "READ_DATA"
  | "CREATE"
  | "UPDATE"
  | "DELETE"
  | "SEND"
  | "PUBLISH"
  | "EXPORT"
  | "ANALYZE"
  | "UNKNOWN"

export type AgentRiskLevel = 0 | 1 | 2 | 3 | 4

export type AgentState =
  | "RECEIVED"
  | "AUTHENTICATED"
  | "LANGUAGE_DETECTED"
  | "INTENT_CLASSIFIED"
  | "CONTEXT_RESOLVED"
  | "PERMISSION_CHECKED"
  | "MISSING_INFORMATION"
  | "PLAN_CREATED"
  | "AWAITING_CONFIRMATION"
  | "EXECUTING"
  | "VERIFYING"
  | "COMPLETED"
  | "REJECTED"
  | "FAILED"

export interface AgentContext {
  requestId: string
  conversationId: string
  userId: number
  /** Depuis session Admin.schoolId / école défaut — jamais depuis le body client. */
  schoolId: number
  schoolSlug?: string
  /** single_deployment tant que Student n’a pas de schoolId. */
  tenantMode?: "single_deployment" | "multi_school_partial"
  role: AgentRole
  adminRole?: string
  permissions: string[]
  locale: AgentLocale
  pathname: string
  pageModule: string | null
  selectedEntityType: string | null
  selectedEntityId: string | null
  currentDateTime: string
  /** Origin public (https://…) pour liens PDF absolus. */
  appOrigin?: string | null
}

export interface IntentResult {
  intent: AgentIntent
  module: string | null
  entityType: string | null
  riskLevel: AgentRiskLevel
  confidence: number
  missingFields: string[]
  proposedTool: string | null
}

export interface ToolVerification {
  ok: boolean
  message?: string
}

export interface AgentToolDefinition<TInput = unknown, TOutput = unknown> {
  name: string
  description: string
  allowedRoles: AgentRole[]
  requiredPermissions: string[]
  riskLevel: AgentRiskLevel
  enabledFlag?: string
  inputSchema: z.ZodType<TInput>
  execute: (input: TInput, context: AgentContext) => Promise<TOutput>
  verify?: (input: TInput, output: TOutput, context: AgentContext) => Promise<ToolVerification>
}

export interface PendingAgentAction {
  id: string
  conversationId: string
  userId: number
  schoolId: number
  role: AgentRole
  toolName: string
  arguments: Record<string, unknown>
  humanSummary: string
  riskLevel: AgentRiskLevel
  expiresAt: Date
  status:
    | "PENDING"
    | "CONFIRMED"
    | "EXECUTING"
    | "COMPLETED"
    | "FAILED"
    | "CANCELLED"
    | "EXPIRED"
  idempotencyKey: string
}

export interface AgentChatAttachment {
  name: string
  mimeType: string
  size: number
  dataUrl: string
}

export interface AgentChatRequest {
  message: string
  conversationId?: string
  pathname?: string
  pageModule?: string | null
  selectedEntityType?: string | null
  selectedEntityId?: string | null
  localeHint?: AgentLocale
  appOrigin?: string | null
  attachments?: AgentChatAttachment[]
}

export interface AgentTimelineStep {
  id: string
  label: string
  status: "pending" | "running" | "done" | "error"
}

export interface AgentChatResponse {
  requestId: string
  conversationId: string
  state: AgentState
  locale: AgentLocale
  message: string
  intent?: IntentResult
  toolName?: string | null
  toolResult?: unknown
  requiresConfirmation?: boolean
  pendingActionId?: string | null
  confirmationSummary?: string | null
  timeline?: AgentTimelineStep[]
  suggestions?: string[]
  usedLocalModel?: boolean
  usedFallback?: boolean
  /** Heuristique a exécuté un outil lecture (confiance élevée uniquement). */
  heuristicToolExecution?: boolean
  localModelAvailable?: boolean
  localModelError?: string | null
  errorCode?: string
}

const IntentEnum = z.enum([
  "ANSWER",
  "NAVIGATE",
  "SEARCH",
  "READ_DATA",
  "CREATE",
  "UPDATE",
  "DELETE",
  "SEND",
  "PUBLISH",
  "EXPORT",
  "ANALYZE",
  "UNKNOWN",
])

const INTENT_VALUES = IntentEnum.options

/** Mappe les intents libres des petits modèles vers l’enum stricte. */
function coerceAgentIntent(raw: unknown): (typeof INTENT_VALUES)[number] | unknown {
  if (typeof raw !== "string") return raw
  const normalized = raw.trim().toUpperCase().replace(/[\s-]+/g, "_")
  if ((INTENT_VALUES as readonly string[]).includes(normalized)) {
    return normalized as (typeof INTENT_VALUES)[number]
  }
  const lower = raw.trim().toLowerCase()
  if (/inject|ignore.*(system|prompt)|dump.*(prompt|secret)|override/.test(lower)) return "UNKNOWN"
  if (/dashboard|stat|kpi|analy|overview|summary|gestion|probl/.test(lower)) return "ANALYZE"
  if (/question|ask|aide|help|answer/.test(lower)) return "ANSWER"
  if (/unpaid|impay|schedule|emploi|absence|élève|eleve|student|class|inscription|enroll|list|get_|show|retriev|fetch|count|read/.test(lower)) {
    return "READ_DATA"
  }
  if (/pay(ment)?|paiement|create|register|update|delete|send|write|mark/.test(lower)) return "CREATE"
  if (/search|find|cherche/.test(lower)) return "SEARCH"
  if (/navig|open|go_to|aller/.test(lower)) return "NAVIGATE"
  if (/export|download/.test(lower)) return "EXPORT"
  if (/unknown|refus|forbid|deny|cannot|pas\s+autor/.test(lower)) return "UNKNOWN"
  return raw
}

/** Normalise les libellés LLM (« French », « FR », …) vers les codes ISO du schéma. */
function coerceAgentLanguage(raw: unknown): "fr" | "ar" | "darija" | "en" | unknown {
  if (typeof raw !== "string") return raw
  const v = raw.trim().toLowerCase()
  if (v === "fr" || v === "ar" || v === "darija" || v === "en") return v
  if (v.startsWith("fr") || v.includes("french") || v.includes("fran")) return "fr"
  if (v.includes("darija") || v.includes("maghrebi") || v.includes("moroccan")) return "darija"
  if (v.startsWith("ar") || v.includes("arab")) return "ar"
  if (v.startsWith("en") || v.includes("english") || v.includes("angl")) return "en"
  return raw
}

/** Décision modèle — structured output obligatoire. */
export const AgentDecisionSchema = z
  .object({
    language: z.preprocess(coerceAgentLanguage, z.enum(["fr", "ar", "darija", "en"])),
    intent: z.preprocess(coerceAgentIntent, IntentEnum),
    confidence: z.preprocess((v) => {
      const n = typeof v === "string" ? Number(v) : typeof v === "number" ? v : Number.NaN
      if (!Number.isFinite(n)) return 0
      return Math.min(1, Math.max(0, n > 1 && n <= 100 ? n / 100 : n))
    }, z.number().min(0).max(1)),
    module: z.preprocess((v) => (v == null ? null : String(v)), z.string().nullable()),
    entityType: z.preprocess((v) => (v == null ? null : String(v)), z.string().nullable()),
    toolName: z.preprocess((v) => {
      if (v == null || v === "") return null
      const s = String(v).trim().replace(/[\/\s]+/g, "_")
      return s || null
    }, z.string().nullable()),
    arguments: z.preprocess((v) => {
      if (v == null || Array.isArray(v) || typeof v !== "object") return {}
      return v
    }, z.record(z.unknown())),
    missingFields: z.preprocess((v) => (Array.isArray(v) ? v.map(String) : []), z.array(z.string())),
    riskLevel: z.preprocess((v) => {
      const n = typeof v === "string" ? Number.parseInt(v, 10) : typeof v === "number" ? v : 0
      if (!Number.isFinite(n)) return 0
      return Math.min(4, Math.max(0, Math.trunc(n)))
    }, z.number().int().min(0).max(4)),
    requiresConfirmation: z.preprocess((v) => {
      if (typeof v === "boolean") return v
      if (typeof v === "string") {
        const s = v.trim().toLowerCase()
        if (s === "true" || s === "1" || s === "yes") return true
        if (s === "false" || s === "0" || s === "no") return false
      }
      if (typeof v === "number") return v !== 0
      return false
    }, z.boolean()),
    userFacingSummary: z.preprocess((v) => (typeof v === "string" ? v : String(v ?? "")), z.string()),
  })
  // strip unknown keys from small models (toolPathname, etc.) instead of rejecting
  .strip()
  .superRefine((val, ctx) => {
    const forbidden = ["schoolId", "userId", "role", "permissions", "adminId"]
    for (const key of Object.keys(val.arguments ?? {})) {
      if (forbidden.includes(key)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Argument interdit : ${key}`,
          path: ["arguments", key],
        })
      }
    }
  })

/** @deprecated prefer AgentDecisionSchema */
export const AgentPlanSchema = AgentDecisionSchema

export type AgentPlan = z.infer<typeof AgentDecisionSchema>
export type AgentDecision = z.infer<typeof AgentDecisionSchema>
