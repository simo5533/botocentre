import { z } from "zod"
import { errorResponse, successResponse } from "@/lib/api-response"
import { cancelPending } from "@/lib/agent/persistence"
import { resolveSchoolFromAdminId, resolveSchoolForStudent } from "@/lib/agent/school-context"
import { resolveAgentSession } from "@/lib/agent/session"

const bodySchema = z
  .object({
    pendingActionId: z.string().min(1).max(80),
    portal: z.enum(["admin", "prof", "student", "parent"]).optional(),
  })
  .strict()

export async function POST(req: Request) {
  try {
    const parsed = bodySchema.safeParse(await req.json())
    if (!parsed.success) {
      return errorResponse("Annulation invalide", 400, "VALIDATION_ERROR")
    }
    const session = await resolveAgentSession(parsed.data.portal, req)
    const school =
      session.role === "STUDENT" || session.role === "PARENT"
        ? await resolveSchoolForStudent()
        : await resolveSchoolFromAdminId(session.userId)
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
