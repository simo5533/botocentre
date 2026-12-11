import { z } from "zod"
import { errorResponse, successResponse } from "@/lib/api-response"
import { AgentAttachmentSchema, validateAgentAttachments } from "@/lib/agent/attachments"
import { runAgentChat } from "@/lib/agent/orchestrator"
import { originFromRequest } from "@/lib/app-base-url"
import { logger } from "@/lib/logger"
import { resolveAgentSession, type AgentPortal } from "@/lib/agent/session"

const bodySchema = z
  .object({
    message: z.string().trim().max(2000).default(""),
    conversationId: z.string().min(1).max(80).optional(),
    pathname: z.string().max(300).optional(),
    pageModule: z.string().max(80).nullable().optional(),
    selectedEntityType: z.string().max(80).nullable().optional(),
    selectedEntityId: z.string().max(80).nullable().optional(),
    localeHint: z.enum(["fr", "ar", "darija", "en"]).optional(),
    portal: z.enum(["admin", "prof", "student", "parent"]).optional(),
    attachments: z.array(AgentAttachmentSchema).max(3).optional(),
  })
  .strict()
  .refine((v) => v.message.trim().length > 0 || (v.attachments?.length ?? 0) > 0, {
    message: "Message ou pièce jointe requis",
  })

export async function POST(req: Request) {
  try {
    const json = await req.json()
    const parsed = bodySchema.safeParse(json)
    if (!parsed.success) {
      return errorResponse("Requête agent invalide", 400, "VALIDATION_ERROR")
    }

    const attachmentCheck = validateAgentAttachments(parsed.data.attachments ?? [])
    if (!attachmentCheck.ok) {
      return errorResponse(attachmentCheck.error, 400, "VALIDATION_ERROR")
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
        message: parsed.data.message.trim() || "Voici un fichier pour le centre.",
        conversationId: parsed.data.conversationId,
        pathname: parsed.data.pathname,
        pageModule: parsed.data.pageModule,
        selectedEntityType: parsed.data.selectedEntityType,
        selectedEntityId: parsed.data.selectedEntityId,
        localeHint: parsed.data.localeHint,
        appOrigin: originFromRequest(req),
        attachments: attachmentCheck.attachments,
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
