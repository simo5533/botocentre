import { logAuditEvent } from "@/lib/audit"
import type { AgentContext } from "./types"

export async function logAgentAudit(input: {
  context: AgentContext
  action: string
  toolName?: string
  status: "SUCCESS" | "ERROR"
  details?: Record<string, unknown>
  error?: string
}): Promise<void> {
  await logAuditEvent({
    actorType: "ADMIN",
    actorId: input.context.userId,
    action: `AGENT_${input.action}`,
    entityType: input.toolName ? "AgentTool" : "Agent",
    details: {
      role: input.context.role,
      schoolId: input.context.schoolId,
      conversationId: input.context.conversationId,
      pathname: input.context.pathname,
      toolName: input.toolName,
      ...input.details,
    },
    requestId: input.context.requestId,
    status: input.status,
    error: input.error,
  })
}
