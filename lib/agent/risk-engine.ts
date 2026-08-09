import type { AgentRiskLevel } from "./types"

export function requiresConfirmation(riskLevel: AgentRiskLevel): boolean {
  return riskLevel >= 2
}

export function riskLabel(level: AgentRiskLevel): string {
  switch (level) {
    case 0:
      return "Conversation"
    case 1:
      return "Lecture"
    case 2:
      return "Écriture limitée"
    case 3:
      return "Action sensible"
    case 4:
      return "Irréversible"
  }
}
