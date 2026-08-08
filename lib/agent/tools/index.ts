import { registerAdminReadTools } from "./admin-read"
import { registerProfessorReadTools } from "./professor-read"

let registered = false

/** Enregistre les outils Phase 1 (lecture). Idempotent. */
export function ensureAgentToolsRegistered(): void {
  if (registered) return
  registerAdminReadTools()
  registerProfessorReadTools()
  registered = true
}
