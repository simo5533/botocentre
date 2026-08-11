import { registerAdminReadTools } from "./admin-read"
import { registerAdminActionTools } from "./admin-tool-registry"
import { registerProfessorReadTools } from "./professor-read"
import { registerProfessorActionTools } from "./professor-actions"

let registered = false

/**
 * Enregistre les outils agent.
 * Admin : registre unique (lectures + écritures + guides) via admin-tool-registry.
 * Les anciens admin_list_* restent pour compat heuristique / eval Phase 1.
 */
export function ensureAgentToolsRegistered(): void {
  if (registered) return
  registerAdminActionTools()
  registerAdminReadTools()
  registerProfessorReadTools()
  registerProfessorActionTools()
  registered = true
}
