/**
 * Repli OpenAI pour l’admin quand le LLM local ne planifie pas.
 * Réutilise les mêmes outils métier (executeAdminTool).
 */
import { openai, OPENAI_CONFIG } from "@/lib/openai"
import { adminSystemPrompt } from "@/ai/assistant/admin-ai-assistant"
import {
  adminToolsToOpenAIFunctions,
  executeAdminTool,
} from "@/ai/assistant/admin-ai-tools"
import { logger } from "@/lib/logger"
import { agentConfig } from "./config"
import type { AgentContext } from "./types"

export async function runAdminOpenAiFallback(
  question: string,
  context: AgentContext,
): Promise<{ ok: true; answer: string } | { ok: false; error: string }> {
  if (!agentConfig.fallbackOpenAiWhenLocalDown && !agentConfig.preferOpenAiForAdminWrites) {
    return { ok: false, error: "Repli OpenAI désactivé (AGENT_FALLBACK_OPENAI)." }
  }
  if (!openai) {
    return { ok: false, error: "OPENAI_API_KEY absente — impossible de basculer." }
  }

  const tools = adminToolsToOpenAIFunctions()
  const userContext = [
    `Administrateur id=${context.userId} rôle=${context.adminRole || "ADMIN"}.`,
    "Exécute les outils si la tâche est claire. Pour une suppression, exige une confirmation verbale explicite dans le dialogue.",
    "",
    "=== QUESTION ===",
    question,
  ].join("\n")

  try {
    const completionParams = {
      model: OPENAI_CONFIG.model,
      messages: [
        { role: "system" as const, content: adminSystemPrompt },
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
            const parsedArgs = JSON.parse(toolCall.function.arguments || "{}") as Record<string, unknown>
            // Chemin OpenAI : pas de bouton Confirmer — la tâche chat vaut confirmation.
            if (String(toolCall.function.name).startsWith("delete")) {
              parsedArgs.confirm = true
            }
            const result = await executeAdminTool(
              {
                name: toolCall.function.name,
                arguments: parsedArgs,
              },
              { adminId: context.userId },
            )
            return {
              role: "tool" as const,
              tool_call_id: toolCall.id,
              content: JSON.stringify(result),
            }
          } catch (err) {
            logger.error(`[agent/openai-fallback] tool ${toolCall.function.name}`, err)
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
          { role: "user" as const, content: userContext },
          message!,
          ...toolResults,
        ],
      })
    }

    const answer = completion.choices[0]?.message?.content?.trim()
    if (!answer) return { ok: false, error: "Réponse OpenAI vide." }
    return { ok: true, answer }
  } catch (e) {
    logger.error("[agent/openai-fallback]", e)
    return { ok: false, error: e instanceof Error ? e.message : "Échec OpenAI" }
  }
}
