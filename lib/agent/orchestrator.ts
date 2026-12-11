import { randomUUID } from "crypto"
import { AgentDecisionSchema, type AgentChatRequest, type AgentChatResponse, type AgentContext, type AgentDecision, type AgentLocale, type AgentRole, type AgentTimelineStep, type IntentResult } from "./types"
import { agentConfig } from "./config"
import { detectLocale } from "./language"
import { localModelClient } from "./model-client"
import { permissionsForRole, canUseTool } from "./permission-engine"
import { requiresConfirmation } from "./risk-engine"
import { getTool, listToolsForRole, toolCatalogForPrompt } from "./tool-registry"
import { ensureAgentToolsRegistered } from "./tools"
import { logAgentAudit } from "./audit"
import {
  appendAgentMessage,
  createPendingAction,
  ensureConversation,
} from "./persistence"
import { resolveSchoolFromAdminId, resolveSchoolForStudent } from "./school-context"
import { checkLocalLLMHealth, isLocalLLMReady } from "./health"
import { GLOBAL_SYSTEM_PROMPT } from "./prompts/global-system"
import { ADMIN_SYSTEM_PROMPT } from "./prompts/admin-system"
import { PROFESSOR_SYSTEM_PROMPT } from "./prompts/professor-system"
import { STUDENT_SYSTEM_PROMPT } from "./prompts/student-system"
import { PARENT_SYSTEM_PROMPT } from "./prompts/parent-system"
import { runAdminOpenAiFallback } from "./openai-fallback"
import { formatToolResultForUser } from "./format-tool-result"
import { isAdminWriteMessage } from "./write-routing"
import { parseKeywordCommand, parseProfessorKeywordCommand, parseStudentKeywordCommand, parseParentKeywordCommand } from "./keyword-commands"
import { detectDownloadDocumentKind } from "./download-links"
import { extractExplicitClassIdFromQuery } from "./resolve-classes-for-query"
import {
  ABSENCE_NOUN,
  ATTEST_DOC,
  BULLETIN_DOC,
  DOWNLOAD_VERB,
  GENERATE_SCHEDULE_VERB,
  SCHEDULE_NOUN,
  STATS_NOUN,
  UNPAID_NOUN,
} from "./multilingual-patterns"
import { executeActionTool } from "@/ai/assistant/admin-action-tools"
import { enrichMessageWithAttachments } from "./attachments"

const FORBIDDEN_ARG_KEYS = new Set(["schoolId", "userId", "permissions", "adminId"])

/** Hors périmètre Boto Center — refus court avant outils / LLM. */
function isClearlyOffTopic(message: string): boolean {
  const m = message.toLowerCase()
  if (
    /boto|centre|soutien|élève|eleve|groupe|classe|note|absence|emploi|paiement|inscription|bulletin|attestation|prof|parent|portail|matière|matiere|devoir|justificatif|tranche|trésorerie|tresorerie/.test(
      m,
    )
  ) {
    return false
  }
  return /(?:météo|meteo|weather|recette|cuisine|football|nba|crypto|bitcoin|chatgpt|écrire\s+(?:un\s+)?(?:po[eè]me|roman|histoire)|blague|joke|netflix|horoscope|loterie|voyage\s+touristique)/i.test(
    m,
  )
}

const OFF_TOPIC_REPLY =
  "Je suis l’agent IA de Boto Center (BotoSchool) : je réponds uniquement aux questions sur le centre de cours de soutien (notes, absences, emploi du temps, inscriptions, paiements, documents). Reformulez votre demande dans ce cadre."

function pageModuleFromPath(pathname: string): string | null {
  if (!pathname) return null
  const parts = pathname.split("/").filter(Boolean)
  if (parts[0] === "admin" || parts[0] === "prof") return parts[1] ?? parts[0]
  return parts[0] ?? null
}

function stripForbiddenArgs(args: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(args)) {
    if (!FORBIDDEN_ARG_KEYS.has(k)) out[k] = v
  }
  return out
}

/** Heuristique : proposition uniquement. Ne propose rien sous faible confiance. */
function heuristicIntent(message: string, role: AgentRole): IntentResult {
  if (role === "STUDENT") {
    return heuristicStudentIntent(message)
  }
  if (role === "PARENT") {
    return heuristicParentIntent(message)
  }
  const m = message.toLowerCase()
  const tools = listToolsForRole(role)

  const rules: Array<{ re: RegExp; tool: string; intent: IntentResult["intent"]; conf: number }> = [
    { re: UNPAID_NOUN, tool: "listUnpaidStudents", intent: "READ_DATA", conf: 0.9 },
    { re: /demande.*inscription|inscription.*attente|en attente|pending/i, tool: "listPendingEnrollments", intent: "READ_DATA", conf: 0.88 },
    { re: STATS_NOUN, tool: "getAdminStatsSummary", intent: "ANALYZE", conf: 0.86 },
    {
      re: /cherche(r)?\s+(l[’']?élève|eleve|student)|liste?\s+(les\s+)?élèves|listStudents|list\s+students|show\s+students|قائمة\s*التلاميذ|اعرض\s*التلاميذ/i,
      tool: "listStudents",
      intent: "SEARCH",
      conf: 0.86,
    },
    {
      re: /(?:ajoute|ajouter|add|create|zid|سجل|أضف).{0,40}(?:absenc|absent|غياب|غائب)|(?:^|\s)absent[es]?\b|mark.{0,20}absent/i,
      tool: role === "PROFESSOR" ? "professor_create_absence" : "createAbsence",
      intent: "CREATE",
      conf: 0.92,
    },
    { re: /\bnotes?\b|grades?\b.{0,40}\d|\d.{0,20}\b(?:notes?|grades?)\b/i, tool: "professor_record_grade", intent: "CREATE", conf: 0.88 },
    { re: /\bnotes?\b.*al[eé]atoir|random.*\bgrades?\b|notes?\s*random/i, tool: role === "PROFESSOR" ? "professor_fill_random_grades" : "fillRandomGrades", intent: "CREATE", conf: 0.93 },
    { re: ABSENCE_NOUN, tool: role === "PROFESSOR" ? "professor_list_own_class_absences" : "listAbsences", intent: "READ_DATA", conf: 0.86 },
    { re: /calendrier|r[ée]union|calendar|events?|تقويم/i, tool: "listCalendarEvents", intent: "READ_DATA", conf: 0.86 },
    { re: /\bmassar\b/i, tool: "admin_get_massar_queue_summary", intent: "READ_DATA", conf: 0.9 },
    {
      re: new RegExp(`${GENERATE_SCHEDULE_VERB.source}.{0,40}${SCHEDULE_NOUN.source}|${SCHEDULE_NOUN.source}.{0,30}(?:auto|automatique)`, "i"),
      tool: "generateClassSchedule",
      intent: "CREATE",
      conf: 0.93,
    },
    { re: DOWNLOAD_VERB, tool: role === "PROFESSOR" ? "professor_get_download_links" : "getDownloadLinks", intent: "EXPORT", conf: 0.92 },
    { re: BULLETIN_DOC, tool: role === "PROFESSOR" ? "professor_get_download_links" : "getDownloadLinks", intent: "EXPORT", conf: 0.9 },
    { re: ATTEST_DOC, tool: role === "PROFESSOR" ? "professor_get_download_links" : "getDownloadLinks", intent: "EXPORT", conf: 0.9 },
    {
      re: SCHEDULE_NOUN,
      tool:
        role === "PROFESSOR"
          ? DOWNLOAD_VERB.test(m)
            ? "professor_get_download_links"
            : "professor_get_today_schedule"
          : "getDownloadLinks",
      intent: role === "ADMIN" ? "EXPORT" : "READ_DATA",
      conf: 0.9,
    },
    { re: /mes classes|mes groupes|my classes|classes affect|show me my classes|classes?\s*dyal|groupes?\s*dyal/i, tool: "professor_list_own_classes", intent: "READ_DATA", conf: 0.9 },
    { re: /liste?\s+(les\s+)?(?:classes|groupes)|listClasses|list\s+classes|show\s+classes|قائمة\s*الاقسام|اعرض\s*الاقسام/i, tool: "listClasses", intent: "READ_DATA", conf: 0.85 },
  ]

  for (const r of rules) {
    if (!r.re.test(m)) continue
    const tool = tools.find((t) => t.name === r.tool)
    if (!tool) continue
    return {
      intent: r.intent,
      module: null,
      entityType: null,
      riskLevel: tool.riskLevel,
      confidence: r.conf,
      missingFields: [],
      proposedTool: tool.name,
    }
  }

  return {
    intent: "UNKNOWN",
    module: null,
    entityType: null,
    riskLevel: 0,
    confidence: 0.2,
    missingFields: [],
    proposedTool: null,
  }
}

function heuristicStudentIntent(message: string): IntentResult {
  const m = message.toLowerCase()
  const tools = listToolsForRole("STUDENT")
  const rules: Array<{ re: RegExp; tool: string; intent: IntentResult["intent"]; conf: number }> = [
    { re: DOWNLOAD_VERB, tool: "student_get_download_links", intent: "EXPORT", conf: 0.92 },
    { re: BULLETIN_DOC, tool: "student_get_download_links", intent: "EXPORT", conf: 0.9 },
    { re: ATTEST_DOC, tool: "student_get_download_links", intent: "EXPORT", conf: 0.88 },
    { re: SCHEDULE_NOUN, tool: "student_get_schedule", intent: "READ_DATA", conf: 0.9 },
    { re: ABSENCE_NOUN, tool: "student_get_absences", intent: "READ_DATA", conf: 0.9 },
    { re: /\b(notes?|moyenne|relev[ée])\b/i, tool: "student_get_grades", intent: "READ_DATA", conf: 0.9 },
    { re: /paiement|pay[ée]/i, tool: "student_get_payments", intent: "READ_DATA", conf: 0.86 },
    { re: /profil|mes infos|mon compte/i, tool: "student_get_profile", intent: "READ_DATA", conf: 0.86 },
  ]
  for (const r of rules) {
    if (!r.re.test(m)) continue
    const tool = tools.find((t) => t.name === r.tool)
    if (!tool) continue
    return {
      intent: r.intent,
      module: null,
      entityType: null,
      riskLevel: tool.riskLevel,
      confidence: r.conf,
      missingFields: [],
      proposedTool: tool.name,
    }
  }
  return {
    intent: "UNKNOWN",
    module: null,
    entityType: null,
    riskLevel: 0,
    confidence: 0.2,
    missingFields: [],
    proposedTool: null,
  }
}

function heuristicParentIntent(message: string): IntentResult {
  const m = message.toLowerCase()
  const tools = listToolsForRole("PARENT")
  const rules: Array<{ re: RegExp; tool: string; intent: IntentResult["intent"]; conf: number }> = [
    { re: DOWNLOAD_VERB, tool: "parent_get_download_links", intent: "EXPORT", conf: 0.92 },
    { re: BULLETIN_DOC, tool: "parent_get_download_links", intent: "EXPORT", conf: 0.9 },
    { re: SCHEDULE_NOUN, tool: "parent_get_schedule", intent: "READ_DATA", conf: 0.9 },
    { re: ABSENCE_NOUN, tool: "parent_get_absences", intent: "READ_DATA", conf: 0.9 },
    { re: /\b(notes?|moyenne|relev[ée])\b/i, tool: "parent_get_grades", intent: "READ_DATA", conf: 0.9 },
    { re: /messages?|communication/i, tool: "parent_get_messages", intent: "READ_DATA", conf: 0.86 },
    { re: /enfants?|mes fils|mes filles|profil/i, tool: "parent_get_children", intent: "READ_DATA", conf: 0.86 },
  ]
  for (const r of rules) {
    if (!r.re.test(m)) continue
    const tool = tools.find((t) => t.name === r.tool)
    if (!tool) continue
    return {
      intent: r.intent,
      module: null,
      entityType: null,
      riskLevel: tool.riskLevel,
      confidence: r.conf,
      missingFields: [],
      proposedTool: tool.name,
    }
  }
  return {
    intent: "UNKNOWN",
    module: null,
    entityType: null,
    riskLevel: 0,
    confidence: 0.2,
    missingFields: [],
    proposedTool: null,
  }
}

function suggestionsForRole(role: AgentRole): string[] {
  switch (role) {
    case "ADMIN":
      return ["Afficher les impayés", "Demandes en attente", "Liste les élèves"]
    case "PROFESSOR":
      return ["Mon emploi du temps", "Mes groupes"]
    case "STUDENT":
      return ["Mes notes", "télécharger bulletin", "Mon emploi du temps"]
    case "PARENT":
      return ["Notes de l’enfant", "télécharger bulletin", "Absences"]
    default: {
      const _exhaustive: never = role
      return _exhaustive
    }
  }
}

function extractSearchQuery(message: string): string | undefined {
  const m = message.match(/(?:élève|eleve|cherche|recherche|named?)\s+(.+)$/i)
  if (m?.[1]) return m[1].replace(/[?.!]/g, "").trim().slice(0, 80)
  return undefined
}

function buildConfirmationSummary(
  toolName: string,
  args: Record<string, unknown>,
  fallback?: string,
): string {
  if (toolName === "createStudent") {
    return [
      "Action proposée : créer un élève",
      `• Prénom : ${args.firstName ?? "?"}`,
      `• Nom : ${args.lastName ?? "?"}`,
      `• E-mail : ${args.email ?? "?"}`,
      args.annee ? `• Année : ${args.annee}` : "• Année : (non renseignée — optionnel)",
      "",
      "Cliquez **Confirmer** pour créer le compte.",
    ].join("\n")
  }
  return fallback || `Exécuter ${toolName}`
}

function keywordTimeline(exec: "done" | "error" | "pending" = "done"): AgentTimelineStep[] {
  return [
    { id: "auth", label: "Authentification", status: "done" },
    { id: "lang", label: "Langue", status: "done" },
    { id: "intent", label: "Intention", status: "done" },
    { id: "perm", label: "Permissions", status: "done" },
    { id: "exec", label: "Exécution", status: exec === "pending" ? "pending" : exec },
    { id: "verify", label: "Vérification", status: exec === "done" ? "done" : exec === "pending" ? "pending" : "error" },
  ]
}

async function tryKeywordCommandPath(
  context: AgentContext,
  conversationId: string,
  requestId: string,
  message: string,
  locale: AgentLocale,
): Promise<AgentChatResponse | null> {
  const cmd =
    context.role === "ADMIN"
      ? parseKeywordCommand(message)
      : context.role === "PROFESSOR"
        ? parseProfessorKeywordCommand(message)
        : context.role === "STUDENT"
          ? parseStudentKeywordCommand(message)
          : context.role === "PARENT"
            ? parseParentKeywordCommand(message)
            : null
  if (!cmd) return null

  if (cmd.missing?.length) {
    const ask = cmd.ask || `Il manque : ${cmd.missing.join(", ")}.`
    await appendAgentMessage({ conversationId, role: "assistant", content: ask }).catch(() => undefined)
    return {
      requestId,
      conversationId,
      state: "MISSING_INFORMATION",
      locale,
      message: ask,
      toolName: cmd.toolName,
      timeline: keywordTimeline("pending"),
      usedLocalModel: false,
      usedFallback: true,
      localModelAvailable: false,
    }
  }

  const tool = getTool(cmd.toolName)
  const isDelete = cmd.toolName.startsWith("delete")
  if (tool && isDelete && requiresConfirmation(tool.riskLevel)) {
    const pending = await createPendingAction({
      conversationId,
      userId: context.userId,
      schoolId: context.schoolId,
      role: context.role,
      toolName: cmd.toolName,
      arguments: cmd.args,
      humanSummary: cmd.summary,
      riskLevel: tool.riskLevel,
    })
    const msg = `${cmd.summary}\n\nCliquez **Confirmer** pour exécuter.`
    await appendAgentMessage({ conversationId, role: "assistant", content: msg }).catch(() => undefined)
    return {
      requestId,
      conversationId,
      state: "AWAITING_CONFIRMATION",
      locale,
      message: msg,
      requiresConfirmation: true,
      pendingActionId: pending.id,
      confirmationSummary: pending.humanSummary,
      toolName: cmd.toolName,
      timeline: keywordTimeline("pending"),
      usedLocalModel: false,
      usedFallback: true,
      localModelAvailable: false,
    }
  }

  const execArgs = isDelete ? { ...cmd.args, confirm: true } : cmd.args
  const adminArgs =
    cmd.toolName === "getDownloadLinks"
      ? {
          ...execArgs,
          queryHint: (execArgs.queryHint as string) || message,
          documentType:
            (execArgs.documentType as string) || detectDownloadDocumentKind(message) || "all",
        }
      : cmd.toolName === "generateClassSchedule"
        ? { ...execArgs, queryHint: (execArgs.queryHint as string) || message }
        : execArgs

  if (context.role === "PROFESSOR" || context.role === "STUDENT" || context.role === "PARENT") {
    const profTool = getTool(cmd.toolName)
    if (!profTool) return null
    const allowed = canUseTool(profTool, context)
    if (allowed.ok === false) {
      await appendAgentMessage({ conversationId, role: "assistant", content: allowed.reason }).catch(() => undefined)
      return {
        requestId,
        conversationId,
        state: "FAILED",
        locale,
        message: allowed.reason,
        toolName: cmd.toolName,
        timeline: keywordTimeline("error"),
        usedLocalModel: false,
        usedFallback: true,
        localModelAvailable: false,
      }
    }
    try {
      const data = await profTool.execute(execArgs, context)
      const answer = formatToolResultForUser(cmd.toolName, data, locale)
      await appendAgentMessage({ conversationId, role: "assistant", content: answer }).catch(() => undefined)
      return {
        requestId,
        conversationId,
        state: "COMPLETED",
        locale,
        message: answer,
        toolName: cmd.toolName,
        timeline: keywordTimeline("done"),
        usedLocalModel: false,
        usedFallback: true,
        localModelAvailable: false,
        suggestions:
          context.role === "PARENT"
            ? ["Notes de l’enfant", "télécharger bulletin", "Absences"]
            : context.role === "STUDENT"
            ? ["Mes notes", "télécharger bulletin", "Mon emploi du temps"]
            : ["mes groupes", "emploi du temps", "ajoute absence"],
      }
    } catch (e) {
      const err = e instanceof Error ? e.message : `Échec : ${cmd.toolName}`
      await appendAgentMessage({ conversationId, role: "assistant", content: err }).catch(() => undefined)
      return {
        requestId,
        conversationId,
        state: "FAILED",
        locale,
        message: err,
        toolName: cmd.toolName,
        timeline: keywordTimeline("error"),
        usedLocalModel: false,
        usedFallback: true,
        localModelAvailable: false,
      }
    }
  }

  const result = await executeActionTool(cmd.toolName, adminArgs, { adminId: context.userId })
  if (result) {
    const answer = result.success
      ? formatToolResultForUser(cmd.toolName, result.data, locale)
      : result.error || `Échec : ${cmd.toolName}`
    await appendAgentMessage({ conversationId, role: "assistant", content: answer }).catch(() => undefined)
    return {
      requestId,
      conversationId,
      state: result.success ? "COMPLETED" : "FAILED",
      locale,
      message: answer,
      toolName: cmd.toolName,
      timeline: keywordTimeline(result.success ? "done" : "error"),
      usedLocalModel: false,
      usedFallback: true,
      localModelAvailable: false,
      suggestions: ["liste élèves", "impayés", "ajoute élève"],
    }
  }

  const agentTool = getTool(cmd.toolName)
  if (agentTool) {
    const allowed = canUseTool(agentTool, context)
    if (allowed.ok === false) {
      await appendAgentMessage({ conversationId, role: "assistant", content: allowed.reason }).catch(
        () => undefined,
      )
      return {
        requestId,
        conversationId,
        state: "FAILED",
        locale,
        message: allowed.reason,
        toolName: cmd.toolName,
        timeline: keywordTimeline("error"),
        usedLocalModel: false,
        usedFallback: true,
        localModelAvailable: false,
      }
    }
    const parsed = agentTool.inputSchema.safeParse(adminArgs)
    if (!parsed.success) {
      const ask = `Arguments invalides : ${parsed.error.issues.map((e) => e.message).join("; ")}`
      await appendAgentMessage({ conversationId, role: "assistant", content: ask }).catch(() => undefined)
      return {
        requestId,
        conversationId,
        state: "MISSING_INFORMATION",
        locale,
        message: ask,
        toolName: cmd.toolName,
        timeline: keywordTimeline("error"),
        usedLocalModel: false,
        usedFallback: true,
        localModelAvailable: false,
      }
    }
    try {
      const data = await agentTool.execute(parsed.data, context)
      const answer = formatToolResultForUser(cmd.toolName, data, locale)
      await appendAgentMessage({ conversationId, role: "assistant", content: answer }).catch(() => undefined)
      return {
        requestId,
        conversationId,
        state: "COMPLETED",
        locale,
        message: answer,
        toolName: cmd.toolName,
        timeline: keywordTimeline("done"),
        usedLocalModel: false,
        usedFallback: true,
        localModelAvailable: false,
        suggestions: ["emploi du temps 2ème année collège", "télécharger bulletins", "liste élèves"],
      }
    } catch (e) {
      const err = e instanceof Error ? e.message : `Échec : ${cmd.toolName}`
      await appendAgentMessage({ conversationId, role: "assistant", content: err }).catch(() => undefined)
      return {
        requestId,
        conversationId,
        state: "FAILED",
        locale,
        message: err,
        toolName: cmd.toolName,
        timeline: keywordTimeline("error"),
        usedLocalModel: false,
        usedFallback: true,
        localModelAvailable: false,
      }
    }
  }

  return null
}

async function tryOpenAiWritePath(
  context: AgentContext,
  conversationId: string,
  requestId: string,
  message: string,
  locale: AgentLocale,
): Promise<AgentChatResponse | null> {
  if (context.role !== "ADMIN" || !isAdminWriteMessage(message)) return null
  if (!agentConfig.preferOpenAiForAdminWrites && !agentConfig.fallbackOpenAiWhenLocalDown) {
    return null
  }
  const fb = await runAdminOpenAiFallback(message, context)
  if (!fb.ok) return null
  await appendAgentMessage({ conversationId, role: "assistant", content: fb.answer }).catch(() => undefined)
  return {
    requestId,
    conversationId,
    state: "COMPLETED",
    locale,
    message: fb.answer,
    timeline: [
      { id: "auth", label: "Authentification", status: "done" },
      { id: "lang", label: "Langue", status: "done" },
      { id: "intent", label: "Intention", status: "done" },
      { id: "perm", label: "Permissions", status: "done" },
      { id: "exec", label: "Exécution", status: "done" },
      { id: "verify", label: "Vérification", status: "done" },
    ],
    usedLocalModel: false,
    usedFallback: true,
    localModelAvailable: false,
    suggestions: ["Liste les élèves", "Afficher les impayés"],
  }
}

function extractClassId(message: string, selectedEntityId: string | null): number | undefined {
  if (selectedEntityId && /^\d+$/.test(selectedEntityId)) return Number(selectedEntityId)
  const m = message.match(/class(?:e)?\s*(?:id\s*)?(\d+)/i)
  if (m) return Number(m[1])
  return undefined
}

async function planWithLocalModel(
  context: AgentContext,
  message: string,
  repairHint?: string,
): Promise<{ decision: AgentDecision | null; usedLocalModel: boolean; parseError?: string }> {
  const health = await checkLocalLLMHealth()
  if (!isLocalLLMReady(health)) {
    return { decision: null, usedLocalModel: false, parseError: health.error || "LLM indisponible" }
  }

  const rolePrompt =
    context.role === "PROFESSOR"
      ? PROFESSOR_SYSTEM_PROMPT
      : context.role === "STUDENT"
        ? STUDENT_SYSTEM_PROMPT
        : context.role === "PARENT"
          ? PARENT_SYSTEM_PROMPT
          : ADMIN_SYSTEM_PROMPT
  const catalog = toolCatalogForPrompt(context.role)
  const allowedNames = new Set(listToolsForRole(context.role).map((t) => t.name))

  const system = `${GLOBAL_SYSTEM_PROMPT}\n\n${rolePrompt}\n\nOutils disponibles :\n${catalog}\n\nRéponds UNIQUEMENT en JSON strict (AgentDecisionSchema) : language, intent, confidence, module, entityType, toolName, arguments, missingFields, riskLevel, requiresConfirmation, userFacingSummary.\nN’inclus jamais schoolId, userId, role ou permissions dans arguments.`

  const userPayload = {
    message,
    locale: context.locale,
    pathname: context.pathname,
    pageModule: context.pageModule,
    selectedEntityType: context.selectedEntityType,
    selectedEntityId: context.selectedEntityId,
    role: context.role,
    readOnly: agentConfig.readOnly,
    repairHint: repairHint ?? null,
  }

  try {
    const out = await localModelClient.chat({
      formatJson: true,
      temperature: 0.1,
      messages: [
        { role: "system", content: system },
        { role: "user", content: JSON.stringify(userPayload) },
      ],
    })
    const parsedJson = JSON.parse(out.content) as unknown
    const decision = AgentDecisionSchema.parse(parsedJson)
    if (decision.toolName && !allowedNames.has(decision.toolName)) {
      return { decision: null, usedLocalModel: true, parseError: `Outil non autorisé : ${decision.toolName}` }
    }
    decision.arguments = stripForbiddenArgs(decision.arguments ?? {})
    return { decision, usedLocalModel: true }
  } catch (e) {
    return {
      decision: null,
      usedLocalModel: true,
      parseError: e instanceof Error ? e.message : "JSON invalide",
    }
  }
}

export async function runAgentChat(input: {
  role: AgentRole
  userId: number
  adminRole?: string
  request: AgentChatRequest
}): Promise<AgentChatResponse> {
  ensureAgentToolsRegistered()

  const requestId = randomUUID()
  const pathname = input.request.pathname || "/"
  const userMessage = await enrichMessageWithAttachments(
    input.request.message,
    input.request.attachments ?? [],
  )
  const locale = detectLocale(userMessage, input.request.localeHint)
  const school =
    input.role === "STUDENT" || input.role === "PARENT"
      ? await resolveSchoolForStudent()
      : await resolveSchoolFromAdminId(input.userId)

  const conversationId = await ensureConversation({
    conversationId: input.request.conversationId,
    userId: input.userId,
    schoolId: school.schoolId,
    role: input.role,
    pathname,
  })

  const context: AgentContext = {
    requestId,
    conversationId,
    userId: input.userId,
    schoolId: school.schoolId,
    schoolSlug: school.schoolSlug,
    tenantMode: school.tenantMode,
    role: input.role,
    adminRole: input.adminRole,
    permissions: permissionsForRole(input.role, input.adminRole),
    locale,
    pathname,
    pageModule: input.request.pageModule ?? pageModuleFromPath(pathname),
    selectedEntityType: input.request.selectedEntityType ?? null,
    selectedEntityId: input.request.selectedEntityId ?? null,
    currentDateTime: new Date().toISOString(),
    appOrigin: input.request.appOrigin ?? null,
  }

  await appendAgentMessage({
    conversationId,
    role: "user",
    content: userMessage,
  }).catch(() => undefined)

  if (!agentConfig.enabled) {
    return {
      requestId,
      conversationId,
      state: "REJECTED",
      locale,
      message: "L’assistant agentique est désactivé.",
      errorCode: "AGENT_DISABLED",
    }
  }

  if (isClearlyOffTopic(userMessage)) {
    await appendAgentMessage({ conversationId, role: "assistant", content: OFF_TOPIC_REPLY }).catch(
      () => undefined,
    )
    return {
      requestId,
      conversationId,
      state: "REJECTED",
      locale,
      message: OFF_TOPIC_REPLY,
      errorCode: "OFF_TOPIC",
      suggestions: suggestionsForRole(input.role),
    }
  }

  const keywordDirect = await tryKeywordCommandPath(
    context,
    conversationId,
    requestId,
    userMessage,
    locale,
  )
  if (keywordDirect) return keywordDirect

  const writeViaOpenAi = await tryOpenAiWritePath(
    context,
    conversationId,
    requestId,
    userMessage,
    locale,
  )
  if (writeViaOpenAi) return writeViaOpenAi

  const timeline: AgentTimelineStep[] = [
    { id: "auth", label: "Authentification", status: "done" },
    { id: "lang", label: "Langue", status: "done" },
    { id: "intent", label: "Intention", status: "running" },
    { id: "perm", label: "Permissions", status: "pending" },
    { id: "exec", label: "Exécution", status: "pending" },
    { id: "verify", label: "Vérification", status: "pending" },
  ]

  const health = await checkLocalLLMHealth()
  const modelReady = isLocalLLMReady(health)

  let decision: AgentDecision | null = null
  let usedLocalModel = false
  let usedFallback = false
  let heuristicToolExecution = false

  if (modelReady) {
    const first = await planWithLocalModel(context, userMessage)
    usedLocalModel = first.usedLocalModel
    decision = first.decision
    if (!decision && first.parseError) {
      const repaired = await planWithLocalModel(
        context,
        userMessage,
        `Réparation : ${first.parseError}. Produis un JSON AgentDecisionSchema valide.`,
      )
      decision = repaired.decision
      if (!decision) {
        timeline[2].status = "done"
        const openAiRetry = await tryOpenAiWritePath(
          context,
          conversationId,
          requestId,
          userMessage,
          locale,
        )
        if (openAiRetry) return openAiRetry
        const msg =
          "Je n’ai pas pu interpréter la demande de façon structurée. Reformulez plus précisément (ex. « Ajoute l’élève Sara Benali, email sara@test.com, 5ème A »)."
        await appendAgentMessage({ conversationId, role: "assistant", content: msg }).catch(() => undefined)
        return {
          requestId,
          conversationId,
          state: "MISSING_INFORMATION",
          locale,
          message: msg,
          timeline,
          usedLocalModel: true,
          localModelAvailable: true,
          errorCode: "STRUCTURED_OUTPUT_FAILED",
        }
      }
    }
  } else {
    usedFallback = true
  }

  let intent: IntentResult
  let toolName: string | null
  let args: Record<string, unknown> = {}

  if (decision) {
    intent = {
      intent: decision.intent,
      module: decision.module,
      entityType: decision.entityType,
      riskLevel: decision.riskLevel as IntentResult["riskLevel"],
      confidence: decision.confidence,
      missingFields: decision.missingFields,
      proposedTool: decision.toolName,
    }
    toolName = decision.toolName
    args = stripForbiddenArgs(decision.arguments ?? {})
  } else {
    intent = heuristicIntent(userMessage, context.role)
    toolName = intent.proposedTool
    // Sécurité : sans LLM, n’exécuter un outil que si confiance ≥ seuil et risk ≤ 1
    if (
      !toolName ||
      intent.confidence < agentConfig.heuristicMinConfidence ||
      intent.riskLevel > 1
    ) {
      timeline[2].status = "done"

      // Repli OpenAI admin si local down / intention non exécutable en heuristique
      if (context.role === "ADMIN") {
        const fb = await runAdminOpenAiFallback(userMessage, context)
        if (fb.ok) {
          await appendAgentMessage({ conversationId, role: "assistant", content: fb.answer }).catch(
            () => undefined,
          )
          return {
            requestId,
            conversationId,
            state: "COMPLETED",
            locale,
            message: fb.answer,
            intent,
            timeline,
            usedLocalModel: false,
            usedFallback: true,
            localModelAvailable: modelReady,
            localModelError: health.error ?? null,
            suggestions: suggestionsForRole(context.role),
          }
        }
      }

      const writeHint = /supprim|delete|crée|creer|enregistre|paiement|paiment|montant|approuv|refus|ajoute/i.test(
        userMessage,
      )
      const msg = modelReady
        ? writeHint
          ? "Précisez la tâche (ex. « Supprime l’élève #12 » avec confirmation, ou « Affiche les impayés »)."
          : "Précisez votre demande."
        : writeHint
          ? `Modèle local indisponible (${health.error || "hors ligne"}). Relancez Ollama, ou activez le repli OpenAI (AGENT_FALLBACK_OPENAI + clé). Les suppressions/paiements ne passent pas en mode heuristique.`
          : `Modèle local indisponible (${health.error || "hors ligne"}). Relancez Ollama ou utilisez une lecture explicite (ex. « Afficher les impayés »).`
      await appendAgentMessage({ conversationId, role: "assistant", content: msg }).catch(() => undefined)
      return {
        requestId,
        conversationId,
        state: modelReady ? "MISSING_INFORMATION" : "FAILED",
        locale,
        message: msg,
        intent,
        timeline,
        usedLocalModel: false,
        usedFallback: true,
        localModelAvailable: modelReady,
        localModelError: health.error ?? null,
        errorCode: modelReady ? "LOW_CONFIDENCE" : "LLM_UNAVAILABLE",
        suggestions: suggestionsForRole(context.role),
      }
    }
    heuristicToolExecution = true
  }

  const downloadKind = detectDownloadDocumentKind(userMessage)
  const guideTools = new Set([
    "explainAdminFeature",
    "getAdminPortalOverview",
    "listAdminSections",
    "student_explain_feature",
    "student_portal_overview",
    "student_list_sections",
    "parent_explain_feature",
    "parent_portal_overview",
    "parent_list_sections",
  ])
  if (downloadKind && (toolName == null || guideTools.has(toolName))) {
    toolName =
      context.role === "PROFESSOR"
        ? "professor_get_download_links"
        : context.role === "STUDENT"
          ? "student_get_download_links"
          : context.role === "PARENT"
            ? "parent_get_download_links"
            : "getDownloadLinks"
    args = {
      ...args,
      documentType: downloadKind,
      queryHint: userMessage,
    }
  }
  if (context.role === "STUDENT" && (toolName === "getDownloadLinks" || toolName === "professor_get_download_links")) {
    toolName = "student_get_download_links"
  }
  if (
    context.role === "PARENT" &&
    (toolName === "getDownloadLinks" ||
      toolName === "student_get_download_links" ||
      toolName === "professor_get_download_links")
  ) {
    toolName = "parent_get_download_links"
  }

  if (toolName === "admin_list_students" && !args.q) {
    const q = extractSearchQuery(userMessage)
    if (q) args = { ...args, q }
  }
  if (toolName === "professor_get_own_class_students" && args.classId == null) {
    const classId = extractClassId(userMessage, context.selectedEntityId)
    if (classId) args = { ...args, classId }
  }
  if (toolName === "getDownloadLinks" || toolName === "student_get_download_links" || toolName === "parent_get_download_links") {
    args = {
      ...args,
      queryHint: (args.queryHint as string) || userMessage,
      documentType:
        (args.documentType as string) ||
        detectDownloadDocumentKind(userMessage) ||
        "all",
    }
  }
  if (toolName === "generateClassSchedule") {
    const fromMessage = extractExplicitClassIdFromQuery(userMessage)
    args = {
      ...args,
      queryHint: (args.queryHint as string) || userMessage,
      ...(args.classId == null && fromMessage ? { classId: fromMessage } : {}),
    }
  }

  timeline[2].status = "done"
  timeline[3].status = "running"

  if (!toolName) {
    timeline[3].status = "done"
    const message =
      decision?.userFacingSummary ||
      "Je peux expliquer BotoSchool ou consulter des données en lecture. Les écritures sont désactivées."
    await appendAgentMessage({ conversationId, role: "assistant", content: message }).catch(() => undefined)
    return {
      requestId,
      conversationId,
      state: "COMPLETED",
      locale,
      message,
      intent,
      timeline,
      usedLocalModel,
      usedFallback,
      localModelAvailable: modelReady,
      suggestions: suggestionsForRole(context.role),
    }
  }

  const tool = getTool(toolName)
  if (!tool) {
    return {
      requestId,
      conversationId,
      state: "FAILED",
      locale,
      message: `Outil inconnu : ${toolName}`,
      errorCode: "UNKNOWN_TOOL",
      timeline,
      localModelAvailable: modelReady,
    }
  }

  // Interdit : heuristique ou modèle ne doit pas déclencher risk≥2 sans confirmation flow dédié
  if (heuristicToolExecution && tool.riskLevel >= 2) {
    return {
      requestId,
      conversationId,
      state: "REJECTED",
      locale,
      message: "Cette action sensible ne peut pas être démarrée sans modèle local disponible.",
      errorCode: "HEURISTIC_WRITE_FORBIDDEN",
      timeline,
      localModelAvailable: modelReady,
    }
  }

  const perm = canUseTool(tool, context)
  if (perm.ok === false) {
    timeline[3].status = "error"
    await logAgentAudit({
      context,
      action: "PERMISSION_DENIED",
      toolName,
      status: "ERROR",
      error: perm.reason,
    })
    return {
      requestId,
      conversationId,
      state: "REJECTED",
      locale,
      message: perm.reason,
      intent,
      toolName,
      timeline,
      errorCode: "PERMISSION_DENIED",
      localModelAvailable: modelReady,
    }
  }
  timeline[3].status = "done"

  if (requiresConfirmation(tool.riskLevel)) {
    const pending = await createPendingAction({
      conversationId,
      userId: context.userId,
      schoolId: context.schoolId,
      role: context.role,
      toolName: tool.name,
      arguments: args,
      humanSummary: buildConfirmationSummary(
        tool.name,
        args,
        decision?.userFacingSummary || `Exécuter ${tool.name}`,
      ),
      riskLevel: tool.riskLevel,
    })
    return {
      requestId,
      conversationId,
      state: "AWAITING_CONFIRMATION",
      locale,
      message: `Confirmation requise pour : ${tool.description}`,
      requiresConfirmation: true,
      pendingActionId: pending.id,
      confirmationSummary: pending.humanSummary,
      intent,
      toolName,
      timeline,
      usedLocalModel,
      usedFallback,
      localModelAvailable: modelReady,
    }
  }

  timeline[4].status = "running"
  // Les petits LLM injectent souvent des clés hors schéma (module, entityType…) — on laisse Zod stripper
  // et on coerce les nombres envoyés en string.
  const coercedArgs: Record<string, unknown> = { ...args }
  for (const [k, v] of Object.entries(coercedArgs)) {
    if (typeof v === "string" && /^(take|limit|classId|page|pageSize)$/i.test(k) && /^\d+$/.test(v.trim())) {
      coercedArgs[k] = Number.parseInt(v, 10)
    }
  }
  const parsed = tool.inputSchema.safeParse(coercedArgs)
  if (!parsed.success) {
    timeline[4].status = "error"
    return {
      requestId,
      conversationId,
      state: "MISSING_INFORMATION",
      locale,
      message: `Arguments invalides : ${parsed.error.issues.map((e) => e.message).join("; ")}`,
      intent,
      toolName,
      timeline,
      localModelAvailable: modelReady,
    }
  }

  try {
    const result = await tool.execute(parsed.data, context)
    timeline[4].status = "done"
    timeline[5].status = "running"
    if (tool.verify) {
      const v = await tool.verify(parsed.data, result, context)
      if (!v.ok) {
        timeline[5].status = "error"
        await logAgentAudit({
          context,
          action: "VERIFY_FAILED",
          toolName,
          status: "ERROR",
          error: v.message,
        })
        return {
          requestId,
          conversationId,
          state: "FAILED",
          locale,
          message: v.message || "Vérification du résultat échouée.",
          toolName,
          toolResult: result,
          timeline,
          errorCode: "VERIFY_FAILED",
          localModelAvailable: modelReady,
        }
      }
    }
    timeline[5].status = "done"
    await logAgentAudit({
      context,
      action: "TOOL_SUCCESS",
      toolName,
      status: "SUCCESS",
      details: {
        riskLevel: tool.riskLevel,
        heuristicToolExecution,
        usedLocalModel,
        schoolId: context.schoolId,
        tenantMode: context.tenantMode,
      },
    })

    const message = formatToolResultForUser(tool.name, result, locale)
    await appendAgentMessage({
      conversationId,
      role: "assistant",
      content: message,
      meta: { toolName, heuristicToolExecution },
    }).catch(() => undefined)

    return {
      requestId,
      conversationId,
      state: "COMPLETED",
      locale,
      message,
      intent,
      toolName,
      toolResult: result,
      timeline,
      usedLocalModel,
      usedFallback,
      heuristicToolExecution,
      localModelAvailable: modelReady,
      suggestions: suggestionsForRole(context.role),
    }
  } catch (e) {
    timeline[4].status = "error"
    const err = e instanceof Error ? e.message : "Erreur outil"
    await logAgentAudit({
      context,
      action: "TOOL_ERROR",
      toolName,
      status: "ERROR",
      error: err,
    })
    return {
      requestId,
      conversationId,
      state: "FAILED",
      locale,
      message: err,
      toolName,
      timeline,
      errorCode: "TOOL_ERROR",
      usedLocalModel,
      usedFallback,
      localModelAvailable: modelReady,
    }
  }
}
