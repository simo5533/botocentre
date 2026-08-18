import { requireAdmin } from "@/lib/admin-auth"
import { requireAuth } from "@/lib/auth"
import { requireParent } from "@/lib/parent-auth"
import { requireProfessor } from "@/lib/prof-auth"
import type { AgentRole } from "./types"

export type AgentPortal = "admin" | "prof" | "student" | "parent"

export async function resolveAgentSession(
  portalHint?: AgentPortal,
  req?: Request,
): Promise<{
  role: AgentRole
  userId: number
  adminRole?: string
}> {
  if (portalHint === "parent") {
    const parent = await requireParent(req)
    return { role: "PARENT", userId: parent.parentId }
  }
  if (portalHint === "student") {
    const payload = await requireAuth()
    if (!payload.studentId) {
      throw new Error("Authentification élève requise")
    }
    return { role: "STUDENT", userId: payload.studentId }
  }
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
    try {
      const prof = await requireProfessor()
      return { role: "PROFESSOR", userId: prof.adminId, adminRole: prof.role }
    } catch {
      try {
        const payload = await requireAuth()
        if (!payload.studentId) {
          throw new Error("Authentification requise")
        }
        return { role: "STUDENT", userId: payload.studentId }
      } catch {
        const parent = await requireParent(req)
        return { role: "PARENT", userId: parent.parentId }
      }
    }
  }
}
