import { z } from "zod"
import { errorResponse, successResponse } from "@/lib/api-response"
import { runAgentChat } from "@/lib/agent/orchestrator"
import { originFromRequest } from "@/lib/app-base-url"
import { logger } from "@/lib/logger"
import { resolveAgentSession, type AgentPortal } from "@/lib/agent/session"

const bodySchema = z
  .object({
    message: z.string().trim().min(1).max(2000),
    conversationId: z.string().min(1).max(80).optional(),
    pathname: z.string().max(300).optional(),
    pageModule: z.string().max(80).nullable().optional(),
    selectedEntityType: z.string().max(80).nullable().optional(),
    selectedEntityId: z.string().max(80).nullable().optional(),
    localeHint: z.enum(["fr", "ar", "darija", "en"]).optional(),
    portal: z.enum(["admin", "prof", "student", "parent"]).optional(),
  })
  .strict()

export async function POST(req: Request) {
  try {
    const json = await req.json()
    const parsed = bodySchema.safeParse(json)
    if (!parsed.success) {
      return errorResponse("Requête agent invalide", 400, "VALIDATION_ERROR")
    }

    const session = await resolveAgentSession(parsed.data.portal as AgentPortal | undefined, req)

    if (session.role === "ADMIN" && session.adminRole === "PROFESSEUR") {
      return errorResponse("Utilisez l’espace professeur pour l’assistant.", 403, "WRONG_PORTAL")
    }

    const result = await runAgentChat({
      role: session.role,
      userId: session.userId,
      adminRole: session.adminRole,
      request: {
        message: parsed.data.message,
        conversationId: parsed.data.conversationId,
        pathname: parsed.data.pathname,
        pageModule: parsed.data.pageModule,
        selectedEntityType: parsed.data.selectedEntityType,
        selectedEntityId: parsed.data.selectedEntityId,
        localeHint: parsed.data.localeHint,
        appOrigin: originFromRequest(req),
      },
    })

    return successResponse(result)
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Erreur agent"
    logger.error("[api/agent/chat]", { error: e instanceof Error ? e : new Error(msg) })
    const unauthorized = /authentif|non authent|expiré|requise|réservé/i.test(msg)
    return errorResponse(msg, unauthorized ? 401 : 500, unauthorized ? "UNAUTHORIZED" : "SERVER_ERROR")
  }
}
