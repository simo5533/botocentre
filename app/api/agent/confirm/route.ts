import { z } from "zod"
import { requireAdmin } from "@/lib/admin-auth"
import { requireProfessor } from "@/lib/prof-auth"
import { errorResponse, successResponse } from "@/lib/api-response"
import {
  claimPendingForExecution,
  completePending,
  findIdempotency,
  saveIdempotency,
} from "@/lib/agent/persistence"
import { getTool } from "@/lib/agent/tool-registry"
import { ensureAgentToolsRegistered } from "@/lib/agent/tools"
import { canUseTool, permissionsForRole } from "@/lib/agent/permission-engine"
import { resolveSchoolFromAdminId } from "@/lib/agent/school-context"
import { logAgentAudit } from "@/lib/agent/audit"
import type { AgentContext, AgentRole } from "@/lib/agent/types"
import { formatToolResultForUser } from "@/lib/agent/format-tool-result"
import { randomUUID } from "crypto"
import { logger } from "@/lib/logger"

const bodySchema = z
  .object({
    pendingActionId: z.string().min(1).max(80),
    portal: z.enum(["admin", "prof"]).optional(),
  })
  .strict()

async function resolveSession(portal?: "admin" | "prof"): Promise<{
  role: AgentRole
  userId: number
  adminRole?: string
}> {
  if (portal === "prof") {
    const p = await requireProfessor()
    return { role: "PROFESSOR", userId: p.adminId, adminRole: p.role }
  }
  try {
    const a = await requireAdmin()
    return { role: "ADMIN", userId: a.adminId, adminRole: a.role }
  } catch {
    const p = await requireProfessor()
    return { role: "PROFESSOR", userId: p.adminId, adminRole: p.role }
  }
}

export async function POST(req: Request) {
  try {
    ensureAgentToolsRegistered()
    const parsed = bodySchema.safeParse(await req.json())
    if (!parsed.success) {
      return errorResponse("Confirmation invalide", 400, "VALIDATION_ERROR")
    }

    const session = await resolveSession(parsed.data.portal)
    const school = await resolveSchoolFromAdminId(session.userId)

    const claimed = await claimPendingForExecution(
      parsed.data.pendingActionId,
      session.userId,
      school.schoolId,
    )
    if (!claimed) {
      return errorResponse("Action introuvable, expirée ou déjà traitée", 409, "NOT_CLAIMABLE")
    }
    if (claimed.role !== session.role) {
      await completePending(claimed.id, "FAILED", undefined, "ROLE_MISMATCH")
      return errorResponse("Action non autorisée", 403, "FORBIDDEN")
    }

    const existing = await findIdempotency(claimed.idempotencyKey)
    if (existing?.status === "SUCCESS") {
      await completePending(claimed.id, "COMPLETED", existing.resultJson ? JSON.parse(existing.resultJson) : undefined)
      return successResponse({
        state: "COMPLETED",
        message: "Action déjà exécutée (idempotence).",
        toolName: claimed.toolName,
        toolResult: existing.resultJson ? JSON.parse(existing.resultJson) : null,
        pendingActionId: claimed.id,
        idempotentReplay: true,
      })
    }

    const tool = getTool(claimed.toolName)
    if (!tool) {
      await completePending(claimed.id, "FAILED", undefined, "UNKNOWN_TOOL")
      return errorResponse("Outil inconnu", 400, "UNKNOWN_TOOL")
    }

    const context: AgentContext = {
      requestId: randomUUID(),
      conversationId: claimed.conversationId,
      userId: session.userId,
      schoolId: school.schoolId,
      schoolSlug: school.schoolSlug,
      tenantMode: school.tenantMode,
      role: session.role,
      adminRole: session.adminRole,
      permissions: permissionsForRole(session.role, session.adminRole),
      locale: "fr",
      pathname: "/",
      pageModule: null,
      selectedEntityType: null,
      selectedEntityId: null,
      currentDateTime: new Date().toISOString(),
    }

    const perm = canUseTool(tool, context)
    if (perm.ok === false) {
      await completePending(claimed.id, "FAILED", undefined, "PERMISSION_DENIED")
      return errorResponse(perm.reason, 403, "PERMISSION_DENIED")
    }

    let execArgs = { ...claimed.arguments }
    // Le LLM ne doit jamais poser confirm=true — injection serveur uniquement
    if (claimed.toolName.startsWith("delete")) {
      execArgs = { ...execArgs, confirm: true }
    }
    // Ne jamais réinjecter un mot de passe dans les logs d’audit
    const args = tool.inputSchema.safeParse(execArgs)
    if (!args.success) {
      await completePending(claimed.id, "FAILED", undefined, "VALIDATION_ERROR")
      return errorResponse("Arguments invalides (stockés)", 400, "VALIDATION_ERROR")
    }

    try {
      const result = await tool.execute(args.data, context)
      if (tool.verify) {
        const v = await tool.verify(args.data, result, context)
        if (!v.ok) {
          await completePending(claimed.id, "FAILED", result, "VERIFY_FAILED")
          await logAgentAudit({
            context,
            action: "CONFIRM_VERIFY_FAILED",
            toolName: tool.name,
            status: "ERROR",
            error: v.message,
          })
          return errorResponse(v.message || "Vérification échouée", 500, "VERIFY_FAILED")
        }
      }
      await saveIdempotency({
        key: claimed.idempotencyKey,
        schoolId: school.schoolId,
        userId: session.userId,
        toolName: tool.name,
        status: "SUCCESS",
        result,
      })
      await completePending(claimed.id, "COMPLETED", result)
      await logAgentAudit({
        context,
        action: "CONFIRM_SUCCESS",
        toolName: tool.name,
        status: "SUCCESS",
        details: { pendingActionId: claimed.id, idempotencyKey: claimed.idempotencyKey },
      })
      const userMessage = formatToolResultForUser(tool.name, result, context.locale)
      return successResponse({
        state: "COMPLETED",
        message: userMessage,
        toolName: tool.name,
        toolResult: result,
        pendingActionId: claimed.id,
      })
    } catch (e) {
      const err = e instanceof Error ? e.message : "Erreur exécution"
      await completePending(claimed.id, "FAILED", undefined, "TOOL_ERROR")
      await logAgentAudit({
        context,
        action: "CONFIRM_ERROR",
        toolName: tool.name,
        status: "ERROR",
        error: err,
      })
      return errorResponse(err, 500, "TOOL_ERROR")
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Erreur"
    logger.error("[api/agent/confirm]", { error: e instanceof Error ? e : new Error(msg) })
    return errorResponse(msg, /authentif|requise/i.test(msg) ? 401 : 500)
  }
}
