import { type NextRequest } from "next/server"
import { z } from "zod"
import { requireAdmin } from "@/lib/admin-auth"
import { errorResponse, successResponse } from "@/lib/api-response"
import { openai, OPENAI_CONFIG } from "@/lib/openai"
import { adminSystemPrompt } from "@/ai/assistant/admin-ai-assistant"
import {
  adminToolsToOpenAIFunctions,
  executeAdminTool,
  getLocalAdminAssistantAnswer,
} from "@/ai/assistant/admin-ai-tools"
import { sanitizeInput } from "@/lib/sanitize"
import { logger } from "@/lib/logger"
import { agentConfig } from "@/lib/agent/config"
import { runAgentChat } from "@/lib/agent/orchestrator"

const historyMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().max(4000),
})

const adminChatSchema = z.object({
  question: z.string().min(1).max(2000),
  history: z.array(historyMessageSchema).max(20).optional(),
  conversationId: z.string().max(80).optional(),
  pathname: z.string().max(300).optional(),
})

/**
 * Compat dashboard : par défaut délègue à l’agent local (/api/agent).
 * OpenAI uniquement si LEGACY_OPENAI_CHAT_ENABLED=true.
 */
export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin()

    const body = await req.json()
    const parsed = adminChatSchema.safeParse(body)

    if (!parsed.success) {
      return errorResponse("Question invalide", 400, "VALIDATION_ERROR")
    }

    const question = sanitizeInput(parsed.data.question)

    if (!agentConfig.legacyOpenAiChatEnabled) {
      const agent = await runAgentChat({
        role: "ADMIN",
        userId: admin.adminId,
        adminRole: admin.role,
        request: {
          message: question,
          conversationId: parsed.data.conversationId,
          pathname: parsed.data.pathname || "/admin/dashboard",
          pageModule: "dashboard",
        },
      })
      return successResponse({
        answer: agent.message,
        usedFallback: Boolean(agent.usedFallback),
        agent,
      })
    }

    const history = parsed.data.history ?? []
    const userContext = [
      `Administrateur connecté : ${admin.email} (rôle : ${admin.role}).`,
      admin.role.toUpperCase() === "SCOLARITE"
        ? "Compte secrétariat : pas d'accès Personnel, Paramètres, Audit logs."
        : "Compte administrateur complet.",
      "",
      "=== QUESTION ===",
      question,
    ].join("\n")

    if (!openai) {
      const answer = getLocalAdminAssistantAnswer(question)
      return successResponse({ answer, usedFallback: true })
    }

    const tools = adminToolsToOpenAIFunctions()
    const conversationHistory = history.map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    }))

    try {
      const completionParams = {
        model: OPENAI_CONFIG.model,
        messages: [
          { role: "system" as const, content: adminSystemPrompt },
          ...conversationHistory,
          { role: "user" as const, content: userContext },
        ],
        temperature: OPENAI_CONFIG.temperature,
        max_tokens: OPENAI_CONFIG.max_tokens,
        tools: tools.length > 0 ? tools : undefined,
        tool_choice: "auto" as const,
      }

      let completion = await openai.chat.completions.create(completionParams)
      const message = completion.choices[0]?.message
      const toolCalls = message?.tool_calls

      if (toolCalls && toolCalls.length > 0) {
        const toolResults = await Promise.all(
          toolCalls.map(async (toolCall) => {
            try {
              const result = await executeAdminTool(
                {
                  name: toolCall.function.name,
                  arguments: JSON.parse(toolCall.function.arguments || "{}"),
                },
                { adminId: admin.adminId },
              )
              return {
                role: "tool" as const,
                tool_call_id: toolCall.id,
                content: JSON.stringify(result),
              }
            } catch (err) {
              logger.error(`[admin/chat] tool ${toolCall.function.name}`, err)
              return {
                role: "tool" as const,
                tool_call_id: toolCall.id,
                content: JSON.stringify({ success: false, error: "Erreur outil" }),
              }
            }
          }),
        )

        completion = await openai.chat.completions.create({
          ...completionParams,
          messages: [
            { role: "system" as const, content: adminSystemPrompt },
            ...conversationHistory,
            { role: "user" as const, content: userContext },
            message!,
            ...toolResults,
          ],
        })
      }

      const answer =
        completion.choices[0]?.message?.content?.trim() ||
        getLocalAdminAssistantAnswer(question)

      return successResponse({ answer, usedFallback: false })
    } catch (openaiErr) {
      logger.error("[admin/chat] OpenAI failed, using fallback", openaiErr)
      const answer = getLocalAdminAssistantAnswer(question)
      return successResponse({ answer, usedFallback: true })
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Erreur serveur"
    if (msg.includes("Authentification") || msg.includes("Non authentifié")) {
      return errorResponse("Authentification admin requise", 401, "UNAUTHORIZED")
    }
    logger.error("[admin/chat] POST failed", err)
    return errorResponse("Impossible de contacter l'assistant", 500, "CHAT_ERROR")
  }
}
