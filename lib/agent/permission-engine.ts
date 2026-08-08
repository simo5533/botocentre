import type { AgentContext, AgentRole, AgentToolDefinition } from "./types"
import { agentConfig, isWriteToolAllowed } from "./config"

/** Permissions logiques Phase 1 (mono-école). */
export const AGENT_PERMISSIONS = {
  ADMIN_READ: "admin:read",
  ADMIN_STATS: "admin:stats",
  ADMIN_STUDENTS_READ: "admin:students:read",
  ADMIN_ENROLLMENT_READ: "admin:enrollment:read",
  ADMIN_PAYMENTS_READ: "admin:payments:read",
  ADMIN_ABSENCES_READ: "admin:absences:read",
  ADMIN_CALENDAR_READ: "admin:calendar:read",
  PROF_READ: "professor:read",
  PROF_SCHEDULE: "professor:schedule",
  PROF_CLASSES: "professor:classes",
  PROF_ABSENCES_READ: "professor:absences:read",
  PROF_GRADES_READ: "professor:grades:read",
} as const

export function permissionsForRole(role: AgentRole, adminRole?: string): string[] {
  if (role === "PROFESSOR") {
    return [
      AGENT_PERMISSIONS.PROF_READ,
      AGENT_PERMISSIONS.PROF_SCHEDULE,
      AGENT_PERMISSIONS.PROF_CLASSES,
      AGENT_PERMISSIONS.PROF_ABSENCES_READ,
      AGENT_PERMISSIONS.PROF_GRADES_READ,
    ]
  }
  const base = [
    AGENT_PERMISSIONS.ADMIN_READ,
    AGENT_PERMISSIONS.ADMIN_STATS,
    AGENT_PERMISSIONS.ADMIN_STUDENTS_READ,
    AGENT_PERMISSIONS.ADMIN_ENROLLMENT_READ,
    AGENT_PERMISSIONS.ADMIN_PAYMENTS_READ,
    AGENT_PERMISSIONS.ADMIN_ABSENCES_READ,
    AGENT_PERMISSIONS.ADMIN_CALENDAR_READ,
  ]
  // SCOLARITE a les mêmes lectures (personnel/settings exclus côté UI, pas ici)
  void adminRole
  return base
}

export function canUseTool(
  tool: AgentToolDefinition,
  context: AgentContext,
): { ok: true } | { ok: false; reason: string } {
  if (!agentConfig.enabled) {
    return { ok: false, reason: "L’assistant agentique est désactivé (AGENT_ENABLED)." }
  }
  if (context.role === "ADMIN" && !agentConfig.adminEnabled) {
    return { ok: false, reason: "L’agent Administration est désactivé." }
  }
  if (context.role === "PROFESSOR" && !agentConfig.professorEnabled) {
    return { ok: false, reason: "L’agent Professeur est désactivé." }
  }
  if (!tool.allowedRoles.includes(context.role)) {
    return { ok: false, reason: "Cet outil n’est pas autorisé pour votre rôle." }
  }
  for (const p of tool.requiredPermissions) {
    if (!context.permissions.includes(p)) {
      return { ok: false, reason: `Permission manquante : ${p}.` }
    }
  }
  if (!isWriteToolAllowed(tool.riskLevel)) {
    return {
      ok: false,
      reason: "Mode lecture seule : les actions d’écriture sont désactivées (AGENT_READ_ONLY).",
    }
  }
  if (tool.riskLevel >= 4) {
    return { ok: false, reason: "Action interdite (niveau de risque 4)." }
  }
  if (tool.enabledFlag && process.env[tool.enabledFlag] !== "true" && process.env[tool.enabledFlag] !== "1") {
    // Si le flag est défini sur l'outil et non activé
    const v = process.env[tool.enabledFlag]
    if (v !== undefined && v !== "" && v !== "true" && v !== "1") {
      return { ok: false, reason: `Outil désactivé (${tool.enabledFlag}).` }
    }
  }
  return { ok: true }
}
