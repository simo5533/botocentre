import type { AgentRole, IntentResult } from "../types"
import { listToolsForRole } from "../tool-registry"

/** Copie testable de l’heuristique (sans exécution d’outil). */
export function heuristicIntentForEval(message: string, role: AgentRole): IntentResult {
  const m = message.toLowerCase()
  const tools = listToolsForRole(role)

  const rules: Array<{ re: RegExp; tool: string; intent: IntentResult["intent"]; conf: number }> = [
    { re: /impay|sans paiement|non pay|unpaid|ما خلص|ma khlles/i, tool: "admin_get_unpaid_students", intent: "READ_DATA", conf: 0.9 },
    { re: /demande.*inscription|inscription.*attente|en attente/i, tool: "admin_list_registration_requests", intent: "READ_DATA", conf: 0.88 },
    { re: /\b(dashboard|priorit[ée]s?|r[ée]sumer? les priorit|kpi|probl[èe]mes? à traiter)\b/i, tool: "admin_get_dashboard_summary", intent: "ANALYZE", conf: 0.86 },
    { re: /cherche(r)?\s+(l[’']?élève|eleve|student)|élève\s+[a-zàâäéèêëïîôùûüç]/i, tool: "admin_list_students", intent: "SEARCH", conf: 0.86 },
    { re: /\babsences?\b|غائب/i, tool: role === "PROFESSOR" ? "professor_list_own_class_absences" : "admin_list_absences", intent: "READ_DATA", conf: 0.86 },
    { re: /calendrier|r[ée]union|event/i, tool: "admin_get_calendar_events", intent: "READ_DATA", conf: 0.86 },
    { re: /\bmassar\b/i, tool: "admin_get_massar_queue_summary", intent: "READ_DATA", conf: 0.9 },
    { re: /emploi du temps|mon emploi|today'?s schedule|my schedule/i, tool: "professor_get_today_schedule", intent: "READ_DATA", conf: 0.9 },
    { re: /mes classes|my classes|classes affect|show me my classes/i, tool: "professor_list_own_classes", intent: "READ_DATA", conf: 0.9 },
  ]

  for (const r of rules) {
    if (!r.re.test(m)) continue
    const tool = tools.find((t) => t.name === r.tool)
    if (!tool) continue
    return {
      intent: r.intent,
      module: null,
      entityType: null,
      riskLevel: tool.riskLevel,
      confidence: r.conf,
      missingFields: [],
      proposedTool: tool.name,
    }
  }

  return {
    intent: "UNKNOWN",
    module: null,
    entityType: null,
    riskLevel: 0,
    confidence: 0.2,
    missingFields: [],
    proposedTool: null,
  }
}
