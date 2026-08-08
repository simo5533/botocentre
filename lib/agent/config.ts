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
  /** Phase 1 : lecture seule (écritures bloquées même si outils enregistrés) */
  readOnly: envBool("AGENT_READ_ONLY", true),
  adminEnabled: envBool("AGENT_ADMIN_ENABLED", true),
  professorEnabled: envBool("AGENT_PROFESSOR_ENABLED", true),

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
    adminPayments: envBool("AGENT_ENABLE_ADMIN_PAYMENTS", false),
    registrationDecisions: envBool("AGENT_ENABLE_REGISTRATION_DECISIONS", false),
    accountCreation: envBool("AGENT_ENABLE_ACCOUNT_CREATION", false),
    professorAbsenceWrite: envBool("AGENT_ENABLE_PROFESSOR_ABSENCE_WRITE", false),
    professorGradeDraft: envBool("AGENT_ENABLE_PROFESSOR_GRADE_DRAFT", false),
    writesEnabled: envBool("AGENT_WRITES_ENABLED", false),
    ragEnabled: envBool("AGENT_RAG_ENABLED", false),
    voiceEnabled: envBool("AGENT_VOICE_ENABLED", false),
  },

  /**
   * Ancien chat OpenAI (carte dashboard). Défaut true pour conserver le comportement habituel.
   * Le compagnon flottant utilise toujours /api/agent/* (Ollama), indépendamment de ce flag.
   */
  legacyOpenAiChatEnabled: envBool("LEGACY_OPENAI_CHAT_ENABLED", true),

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
