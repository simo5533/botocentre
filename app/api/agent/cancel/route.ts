import { z } from "zod"
import { requireAdmin } from "@/lib/admin-auth"
import { requireProfessor } from "@/lib/prof-auth"
import { errorResponse, successResponse } from "@/lib/api-response"
import { cancelPending } from "@/lib/agent/persistence"
import { resolveSchoolFromAdminId } from "@/lib/agent/school-context"
import type { AgentRole } from "@/lib/agent/types"

const bodySchema = z
  .object({
    pendingActionId: z.string().min(1).max(80),
    portal: z.enum(["admin", "prof"]).optional(),
  })
  .strict()

async function resolveUserId(portal?: "admin" | "prof"): Promise<{ userId: number; role: AgentRole }> {
  if (portal === "prof") {
    const p = await requireProfessor()
    return { userId: p.adminId, role: "PROFESSOR" }
  }
  try {
    const a = await requireAdmin()
    return { userId: a.adminId, role: "ADMIN" }
  } catch {
    const p = await requireProfessor()
    return { userId: p.adminId, role: "PROFESSOR" }
  }
}

export async function POST(req: Request) {
  try {
    const parsed = bodySchema.safeParse(await req.json())
    if (!parsed.success) {
      return errorResponse("Annulation invalide", 400, "VALIDATION_ERROR")
    }
    const session = await resolveUserId(parsed.data.portal)
    const school = await resolveSchoolFromAdminId(session.userId)
    const ok = await cancelPending(parsed.data.pendingActionId, session.userId, school.schoolId)
    if (!ok) {
      return errorResponse("Action introuvable ou déjà traitée", 409, "NOT_CANCELLABLE")
    }
    return successResponse({ state: "CANCELLED", pendingActionId: parsed.data.pendingActionId })
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Erreur"
    return errorResponse(msg, /authentif|requise/i.test(msg) ? 401 : 500)
  }
}
