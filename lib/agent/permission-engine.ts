import type { AgentContext, AgentRole, AgentToolDefinition } from "./types"
import { agentConfig, isWriteToolAllowed } from "./config"

/** Permissions logiques Phase 1 (mono-école). */
export const AGENT_PERMISSIONS = {
  ADMIN_READ: "admin:read",
  ADMIN_STATS: "admin:stats",
  ADMIN_STUDENTS_READ: "admin:students:read",
  ADMIN_STUDENTS_WRITE: "admin:students:write",
  ADMIN_STUDENTS_DELETE: "admin:students:delete",
  ADMIN_ENROLLMENT_READ: "admin:enrollment:read",
  ADMIN_ENROLLMENT_WRITE: "admin:enrollment:write",
  ADMIN_PAYMENTS_READ: "admin:payments:read",
  ADMIN_PAYMENTS_WRITE: "admin:payments:write",
  ADMIN_ABSENCES_READ: "admin:absences:read",
  ADMIN_ABSENCES_WRITE: "admin:absences:write",
  ADMIN_ATTESTATIONS_WRITE: "admin:attestations:write",
  ADMIN_CALENDAR_READ: "admin:calendar:read",
  ADMIN_CALENDAR_WRITE: "admin:calendar:write",
  ADMIN_CLASSES_WRITE: "admin:classes:write",
  ADMIN_PERSONNEL_READ: "admin:personnel:read",
  ADMIN_PERSONNEL_WRITE: "admin:personnel:write",
  PROF_READ: "professor:read",
  PROF_SCHEDULE: "professor:schedule",
  PROF_CLASSES: "professor:classes",
  PROF_ABSENCES_READ: "professor:absences:read",
  PROF_ABSENCES_WRITE: "professor:absences:write",
  PROF_GRADES_READ: "professor:grades:read",
  PROF_GRADES_WRITE: "professor:grades:write",
  STUDENT_READ: "student:read",
  STUDENT_GRADES: "student:grades",
  STUDENT_ABSENCES: "student:absences",
  STUDENT_SCHEDULE: "student:schedule",
  STUDENT_ATTESTATIONS_READ: "student:attestations:read",
  STUDENT_ATTESTATIONS_WRITE: "student:attestations:write",
  STUDENT_DOWNLOADS: "student:downloads",
  STUDENT_PAYMENTS: "student:payments",
  PARENT_READ: "parent:read",
  PARENT_GRADES: "parent:grades",
  PARENT_ABSENCES: "parent:absences",
  PARENT_SCHEDULE: "parent:schedule",
  PARENT_DOWNLOADS: "parent:downloads",
  PARENT_TRANSPORT: "parent:transport",
  PARENT_MESSAGES: "parent:messages",
  PARENT_WRITE: "parent:write",
} as const

export function permissionsForRole(role: AgentRole, adminRole?: string): string[] {
  switch (role) {
    case "PARENT":
      return [
        AGENT_PERMISSIONS.PARENT_READ,
        AGENT_PERMISSIONS.PARENT_GRADES,
        AGENT_PERMISSIONS.PARENT_ABSENCES,
        AGENT_PERMISSIONS.PARENT_SCHEDULE,
        AGENT_PERMISSIONS.PARENT_DOWNLOADS,
        AGENT_PERMISSIONS.PARENT_TRANSPORT,
        AGENT_PERMISSIONS.PARENT_MESSAGES,
        AGENT_PERMISSIONS.PARENT_WRITE,
      ]
    case "STUDENT":
      return [
        AGENT_PERMISSIONS.STUDENT_READ,
        AGENT_PERMISSIONS.STUDENT_GRADES,
        AGENT_PERMISSIONS.STUDENT_ABSENCES,
        AGENT_PERMISSIONS.STUDENT_SCHEDULE,
        AGENT_PERMISSIONS.STUDENT_ATTESTATIONS_READ,
        AGENT_PERMISSIONS.STUDENT_ATTESTATIONS_WRITE,
        AGENT_PERMISSIONS.STUDENT_DOWNLOADS,
        AGENT_PERMISSIONS.STUDENT_PAYMENTS,
      ]
    case "PROFESSOR":
      return [
        AGENT_PERMISSIONS.PROF_READ,
        AGENT_PERMISSIONS.PROF_SCHEDULE,
        AGENT_PERMISSIONS.PROF_CLASSES,
        AGENT_PERMISSIONS.PROF_ABSENCES_READ,
        AGENT_PERMISSIONS.PROF_ABSENCES_WRITE,
        AGENT_PERMISSIONS.PROF_GRADES_READ,
        AGENT_PERMISSIONS.PROF_GRADES_WRITE,
      ]
    case "ADMIN": {
      const base: string[] = [
        AGENT_PERMISSIONS.ADMIN_READ,
        AGENT_PERMISSIONS.ADMIN_STATS,
        AGENT_PERMISSIONS.ADMIN_STUDENTS_READ,
        AGENT_PERMISSIONS.ADMIN_STUDENTS_WRITE,
        AGENT_PERMISSIONS.ADMIN_ENROLLMENT_READ,
        AGENT_PERMISSIONS.ADMIN_ENROLLMENT_WRITE,
        AGENT_PERMISSIONS.ADMIN_PAYMENTS_READ,
        AGENT_PERMISSIONS.ADMIN_PAYMENTS_WRITE,
        AGENT_PERMISSIONS.ADMIN_ABSENCES_READ,
        AGENT_PERMISSIONS.ADMIN_ABSENCES_WRITE,
        AGENT_PERMISSIONS.ADMIN_ATTESTATIONS_WRITE,
        AGENT_PERMISSIONS.ADMIN_CALENDAR_READ,
        AGENT_PERMISSIONS.ADMIN_CALENDAR_WRITE,
        AGENT_PERMISSIONS.ADMIN_CLASSES_WRITE,
      ]
      const ar = (adminRole || "").toUpperCase()
      if (ar !== "SCOLARITE") {
        base.push(
          AGENT_PERMISSIONS.ADMIN_PERSONNEL_READ,
          AGENT_PERMISSIONS.ADMIN_PERSONNEL_WRITE,
          AGENT_PERMISSIONS.ADMIN_STUDENTS_DELETE,
        )
      }
      return base
    }
    default: {
      const _exhaustive: never = role
      return _exhaustive
    }
  }
}

const TOOL_FLAG_BY_NAME: Record<string, keyof typeof agentConfig.toolFlags> = {
  createStudent: "createStudent",
  updateStudent: "updateStudent",
  deleteStudent: "deleteStudent",
  recordPayment: "recordPayment",
  deletePayment: "deletePayment",
  approveEnrollment: "approveEnrollment",
  rejectEnrollment: "rejectEnrollment",
  createClass: "createClass",
  updateClass: "updateClass",
  deleteClass: "deleteClass",
  createAbsence: "createAbsence",
  justifyAbsence: "justifyAbsence",
  deleteAbsence: "deleteAbsence",
  updateAttestationStatus: "updateAttestation",
  createCalendarEvent: "createCalendarEvent",
  updateCalendarEvent: "updateCalendarEvent",
  deleteCalendarEvent: "deleteCalendarEvent",
  createPersonnel: "createPersonnel",
  updatePersonnel: "updatePersonnel",
  deletePersonnel: "deletePersonnel",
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
  if (context.role === "STUDENT" && !agentConfig.studentEnabled) {
    return { ok: false, reason: "L’agent Élève est désactivé." }
  }
  if (context.role === "PARENT" && !agentConfig.parentEnabled) {
    return { ok: false, reason: "L’agent Parent est désactivé." }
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
      reason:
        "Le modèle local est momentanément indisponible ou le mode lecture seule est actif. Les actions de modification sont désactivées.",
    }
  }
  const flagKey = TOOL_FLAG_BY_NAME[tool.name]
  if (flagKey && !agentConfig.toolFlags[flagKey]) {
    return { ok: false, reason: `Outil désactivé (AGENT_TOOL_* / ${flagKey}).` }
  }
  // risk 4 = suppression : autorisé si l’outil est un delete* flagué + confirmation UI
  if (tool.enabledFlag) {
    const v = process.env[tool.enabledFlag]
    if (v !== undefined && v !== "" && v !== "true" && v !== "1") {
      return { ok: false, reason: `Outil désactivé (${tool.enabledFlag}).` }
    }
  }
  return { ok: true }
}
