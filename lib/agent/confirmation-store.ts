/**
 * @deprecated Utiliser lib/agent/persistence.ts — conservé pour imports existants.
 */
export {
  createPendingAction,
  getPendingAction,
  makeIdempotencyKey,
  cancelPending as cancelPendingAction,
} from "./persistence"

export async function updatePendingAction(): Promise<void> {
  // no-op : la persistance passe par claimPendingForExecution / completePending
}
