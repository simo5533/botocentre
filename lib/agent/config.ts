/**
 * Configuration agent BotoSchool — auto-hébergé (Ollama / vLLM).
 * Aucune clé OpenAI/Anthropic requise pour l’agent.
 */

function envBool(name: string, fallback: boolean): boolean {
  const v = process.env[name]
  if (v == null || v === "") return fallback
  return v === "1" || v.toLowerCase() === "true" || v === "yes"
}

function envInt(name: string, fallback: number): number {
  const n = Number(process.env[name])
  return Number.isFinite(n) ? n : fallback
}

export const agentConfig = {
  /** Kill switch global */
  enabled: envBool("AGENT_ENABLED", true),
  /** Phase 1 : lecture seule — défaut false pour permettre les écritures agent */
  readOnly: envBool("AGENT_READ_ONLY", false),
  adminEnabled: envBool("AGENT_ADMIN_ENABLED", true),
  professorEnabled: envBool("AGENT_PROFESSOR_ENABLED", true),
  studentEnabled: envBool("AGENT_STUDENT_ENABLED", true),
  parentEnabled: envBool("AGENT_PARENT_ENABLED", true),

  llm: {
    provider: (process.env.LOCAL_LLM_PROVIDER || "ollama") as "ollama" | "vllm",
    baseUrl: (process.env.LOCAL_LLM_BASE_URL || "http://127.0.0.1:11434").replace(/\/$/, ""),
    model: process.env.LOCAL_LLM_MODEL || "qwen3:8b",
    /** Clé interne optionnelle (vLLM privé) — pas une clé cloud publique */
    apiKey: process.env.LOCAL_LLM_API_KEY || "",
  },

  embedding: {
    baseUrl: (process.env.LOCAL_EMBEDDING_BASE_URL || "http://127.0.0.1:11434").replace(/\/$/, ""),
    model: process.env.LOCAL_EMBEDDING_MODEL || "qwen3-embedding:0.6b",
  },

  maxToolCalls: envInt("AGENT_MAX_TOOL_CALLS", 6),
  toolTimeoutMs: envInt("AGENT_TOOL_TIMEOUT_MS", 15000),
  confirmationTtlSeconds: envInt("AGENT_CONFIRMATION_TTL_SECONDS", 600),
  llmTimeoutMs: envInt("AGENT_LLM_TIMEOUT_MS", 45000),

  /** Feature flags outils d’écriture (tous off en Phase 1) */
  flags: {
    adminPayments: envBool("AGENT_ENABLE_ADMIN_PAYMENTS", true),
    registrationDecisions: envBool("AGENT_ENABLE_REGISTRATION_DECISIONS", true),
    accountCreation: envBool("AGENT_ENABLE_ACCOUNT_CREATION", true),
    professorAbsenceWrite: envBool("AGENT_ENABLE_PROFESSOR_ABSENCE_WRITE", true),
    professorGradeDraft: envBool("AGENT_ENABLE_PROFESSOR_GRADE_DRAFT", true),
    writesEnabled: envBool("AGENT_WRITES_ENABLED", true),
    ragEnabled: envBool("AGENT_RAG_ENABLED", false),
    voiceEnabled: envBool("AGENT_VOICE_ENABLED", false),
  },

  /**
   * Flags par outil (écriture). Lectures toujours actives si AGENT_ADMIN_ENABLED.
   * Toutes les actions admin sont on par défaut (confirmation UI pour les suppressions).
   */
  toolFlags: {
    createStudent: envBool("AGENT_TOOL_CREATE_STUDENT", true),
    updateStudent: envBool("AGENT_TOOL_UPDATE_STUDENT", true),
    deleteStudent: envBool("AGENT_TOOL_DELETE_STUDENT", true),
    recordPayment: envBool("AGENT_TOOL_RECORD_PAYMENT", true),
    deletePayment: envBool("AGENT_TOOL_DELETE_PAYMENT", true),
    approveEnrollment: envBool("AGENT_TOOL_APPROVE_ENROLLMENT", true),
    rejectEnrollment: envBool("AGENT_TOOL_REJECT_ENROLLMENT", true),
    createClass: envBool("AGENT_TOOL_CREATE_CLASS", true),
    updateClass: envBool("AGENT_TOOL_UPDATE_CLASS", true),
    deleteClass: envBool("AGENT_TOOL_DELETE_CLASS", true),
    createAbsence: envBool("AGENT_TOOL_CREATE_ABSENCE", true),
    justifyAbsence: envBool("AGENT_TOOL_JUSTIFY_ABSENCE", true),
    deleteAbsence: envBool("AGENT_TOOL_DELETE_ABSENCE", true),
    updateAttestation: envBool("AGENT_TOOL_UPDATE_ATTESTATION", true),
    createCalendarEvent: envBool("AGENT_TOOL_CREATE_CALENDAR_EVENT", true),
    updateCalendarEvent: envBool("AGENT_TOOL_UPDATE_CALENDAR_EVENT", true),
    deleteCalendarEvent: envBool("AGENT_TOOL_DELETE_CALENDAR_EVENT", true),
    createPersonnel: envBool("AGENT_TOOL_CREATE_PERSONNEL", true),
    updatePersonnel: envBool("AGENT_TOOL_UPDATE_PERSONNEL", true),
    deletePersonnel: envBool("AGENT_TOOL_DELETE_PERSONNEL", true),
  },

  /**
   * Ancien chat OpenAI. Défaut false : Dashboard + FAB utilisent /api/agent/*.
   */
  legacyOpenAiChatEnabled: envBool("LEGACY_OPENAI_CHAT_ENABLED", false),

  /**
   * Si Ollama/vLLM est down ou ne planifie pas : repli OpenAI (outils admin) pour le rôle ADMIN.
   * Défaut true — évite un assistant bloqué quand le local échoue.
   */
  fallbackOpenAiWhenLocalDown: envBool("AGENT_FALLBACK_OPENAI", true),

  /**
   * Tâches d’écriture admin → OpenAI direct (plus fiable que qwen3:1.7b pour createStudent, etc.).
   */
  preferOpenAiForAdminWrites: envBool("AGENT_PREFER_OPENAI_WRITES", true),

  /**
   * Confiance minimale pour exécuter un outil en mode heuristique (sans LLM).
   * En dessous : aide / reformulation uniquement — pas de données métier.
   */
  heuristicMinConfidence: Number(process.env.AGENT_HEURISTIC_MIN_CONFIDENCE || "0.85"),
} as const

export function isWriteToolAllowed(riskLevel: number): boolean {
  if (!agentConfig.enabled) return false
  if (!agentConfig.flags.writesEnabled && riskLevel >= 2) return false
  if (agentConfig.readOnly && riskLevel >= 2) return false
  return true
}
