import { requireAdmin } from "@/lib/admin-auth"
import { requireAuth } from "@/lib/auth"
import { requireProfessor } from "@/lib/prof-auth"
import type { AgentRole } from "./types"

export type AgentPortal = "admin" | "prof" | "student"

export async function resolveAgentSession(portalHint?: AgentPortal): Promise<{
  role: AgentRole
  userId: number
  adminRole?: string
}> {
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
      const payload = await requireAuth()
      if (!payload.studentId) {
        throw new Error("Authentification requise")
      }
      return { role: "STUDENT", userId: payload.studentId }
    }
  }
}
