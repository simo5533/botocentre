import { z } from "zod"
import { requireAdmin } from "@/lib/admin-auth"
import { requireProfessor } from "@/lib/prof-auth"
import { errorResponse, successResponse } from "@/lib/api-response"
import { runAgentChat } from "@/lib/agent/orchestrator"
import type { AgentRole } from "@/lib/agent/types"
import { originFromRequest } from "@/lib/app-base-url"
import { logger } from "@/lib/logger"

const bodySchema = z
  .object({
    message: z.string().trim().min(1).max(2000),
    conversationId: z.string().min(1).max(80).optional(),
    pathname: z.string().max(300).optional(),
    pageModule: z.string().max(80).nullable().optional(),
    selectedEntityType: z.string().max(80).nullable().optional(),
    selectedEntityId: z.string().max(80).nullable().optional(),
    localeHint: z.enum(["fr", "ar", "darija", "en"]).optional(),
    /** Indiqué par le client ; la session serveur décide réellement. */
    portal: z.enum(["admin", "prof"]).optional(),
  })
  .strict()

async function resolveAgentSession(portalHint?: "admin" | "prof"): Promise<{
  role: AgentRole
  userId: number
  adminRole?: string
}> {
  // Prefer explicit portal hint, then try matching cookie.
  if (portalHint === "prof") {
    const prof = await requireProfessor()
    return { role: "PROFESSOR", userId: prof.adminId, adminRole: prof.role }
  }
  if (portalHint === "admin") {
    const admin = await requireAdmin()
    return { role: "ADMIN", userId: admin.adminId, adminRole: admin.role }
  }

  try {
    const admin = await requireAdmin()
    return { role: "ADMIN", userId: admin.adminId, adminRole: admin.role }
  } catch {
    const prof = await requireProfessor()
    return { role: "PROFESSOR", userId: prof.adminId, adminRole: prof.role }
  }
}

export async function POST(req: Request) {
  try {
    const json = await req.json()
    const parsed = bodySchema.safeParse(json)
    if (!parsed.success) {
      return errorResponse("Requête agent invalide", 400, "VALIDATION_ERROR")
    }

    const session = await resolveAgentSession(parsed.data.portal)

    // Un compte PROFESSEUR ne doit pas utiliser le portail admin via ce canal.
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
    const unauthorized =
      /authentif|non authent|expiré|requise|réservé/i.test(msg)
    return errorResponse(msg, unauthorized ? 401 : 500, unauthorized ? "UNAUTHORIZED" : "SERVER_ERROR")
  }
}
