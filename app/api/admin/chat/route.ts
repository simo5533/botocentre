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
})

/** Bridge UI dashboard → agent local (Ollama) quand OpenAI legacy est off. */
async function answerViaLocalAgent(input: {
  adminId: number
  adminRole: string
  question: string
}): Promise<{ answer: string; usedFallback: boolean; source: "agent" }> {
  const result = await runAgentChat({
    role: "ADMIN",
    userId: input.adminId,
    adminRole: input.adminRole,
    request: {
      message: input.question,
      pathname: "/admin/dashboard",
      pageModule: "dashboard",
      localeHint: "fr",
    },
  })
  return {
    answer: result.message || "Je n’ai pas pu répondre. Réessayez.",
    usedFallback: Boolean(result.usedFallback),
    source: "agent",
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin()

    const body = await req.json()
    const parsed = adminChatSchema.safeParse(body)

    if (!parsed.success) {
      return errorResponse("Question invalide", 400, "VALIDATION_ERROR")
    }

    const question = sanitizeInput(parsed.data.question)
    const history = parsed.data.history ?? []

    // Par défaut : assistant agentique local (ne plus renvoyer 410 / « désactivé »).
    if (!agentConfig.legacyOpenAiChatEnabled) {
      if (admin.role === "PROFESSEUR") {
        return errorResponse("Utilisez l’espace professeur pour l’assistant.", 403, "WRONG_PORTAL")
      }
      try {
        const out = await answerViaLocalAgent({
          adminId: admin.adminId,
          adminRole: admin.role,
          question,
        })
        return successResponse(out)
      } catch (agentErr) {
        logger.error("[admin/chat] agent bridge failed", agentErr)
        const answer = getLocalAdminAssistantAnswer(question)
        return successResponse({ answer, usedFallback: true, source: "heuristic" })
      }
    }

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
      // Pas de clé OpenAI → bascule agent local
      try {
        const out = await answerViaLocalAgent({
          adminId: admin.adminId,
          adminRole: admin.role,
          question,
        })
        return successResponse(out)
      } catch {
        const answer = getLocalAdminAssistantAnswer(question)
        return successResponse({ answer, usedFallback: true })
      }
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
              const result = await executeAdminTool({
                name: toolCall.function.name,
                arguments: JSON.parse(toolCall.function.arguments || "{}"),
              })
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
